<<<<<<< Updated upstream
from rest_framework.permissions import AllowAny
from rest_framework.viewsets import ModelViewSet

from chat.models import ChatMessage, ChatSession
from chat.serializers import ChatMessageSerializer, ChatSessionSerializer


class ChatSessionViewSet(ModelViewSet):
    serializer_class = ChatSessionSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = ChatSession.objects.select_related("subject", "user")
        if self.request.user and self.request.user.is_authenticated:
            return queryset.filter(user=self.request.user)

        guest_id = self.request.headers.get("X-Guest-Id")
        if not guest_id:
            return queryset.none()
        return queryset.filter(user__isnull=True, guest_id=guest_id)


class ChatMessageViewSet(ModelViewSet):
    serializer_class = ChatMessageSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = ChatMessage.objects.select_related("session", "session__user")
        if self.request.user and self.request.user.is_authenticated:
            return queryset.filter(session__user=self.request.user)

        guest_id = self.request.headers.get("X-Guest-Id")
        if not guest_id:
            return queryset.none()
        return queryset.filter(session__user__isnull=True, session__guest_id=guest_id)
=======
import uuid
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny

from .models import ChatMessage, ChatSession
from .serializers import ChatMessageSerializer


def _get_or_create_session(request):
    """Get or create a chat session for the current user/guest."""
    if request.user and request.user.is_authenticated:
        user = request.user
        guest_id = None
    else:
        user = None
        guest_id = request.headers.get("X-Guest-Id") or str(uuid.uuid4())

    subject_id = request.data.get("subject")
    if subject_id:
        from subjects.models import Subject
        try:
            subject = Subject.objects.get(id=subject_id)
        except Subject.DoesNotExist:
            subject = None
    else:
        # Get or create a default subject
        from subjects.models import Subject
        subject = Subject.objects.first()
        if not subject:
            subject = Subject.objects.create(
                subject_code="DEFAULT",
                subject_name="General",
                description="Default subject for chat sessions",
            )

    session = ChatSession.objects.filter(
        user=user,
        guest_id=guest_id,
        is_active=True,
    ).order_by("-updated_at").first()

    if not session:
        session = ChatSession.objects.create(
            user=user,
            guest_id=guest_id,
            subject=subject,
            title="Cuộc trò chuyện mới",
        )

    return session


class ChatView(APIView):
    """
    POST /api/chat/
    Creates a user message + bot echo response in a session.
    Returns { response: "bot reply text", session_id: int }
    """
    permission_classes = [AllowAny]

    def post(self, request):
        message_text = request.data.get("message", "").strip()
        if not message_text:
            return Response(
                {"error": "Message cannot be empty."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        session = _get_or_create_session(request)

        # Update session title from first message
        if session.title == "Cuộc trò chuyện mới":
            session.title = message_text[:40] + ("..." if len(message_text) > 40 else "")
            session.save(update_fields=["title"])

        # Save user message
        user_msg = ChatMessage.objects.create(
            session=session,
            sender=ChatMessage.Sender.USER,
            content=message_text,
        )

        # Echo bot response (replace with AI integration later)
        # Simple echo: repeat in Vietnamese style
        echo_responses = [
            f"Tôi đã nhận được câu hỏi của bạn: '{message_text}'. Đây là phản hồi tự động từ hệ thống. Vui lòng đợi phiên bản AI sẵn sàng.",
            f"Cảm ơn bạn đã hỏi! Tôi sẽ cố gắng hỗ trợ: '{message_text}'.",
            f"Tin nhắn của bạn đã được ghi nhận. Nội dung: '{message_text}'. Hệ thống AI đang được cập nhật.",
        ]
        import random
        bot_content = random.choice(echo_responses)

        bot_msg = ChatMessage.objects.create(
            session=session,
            sender=ChatMessage.Sender.BOT,
            content=bot_content,
        )

        return Response({
            "response": bot_content,
            "session_id": session.id,
            "user_message": ChatMessageSerializer(user_msg).data,
            "bot_message": ChatMessageSerializer(bot_msg).data,
        })
>>>>>>> Stashed changes
