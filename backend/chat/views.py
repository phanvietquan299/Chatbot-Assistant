<<<<<<< Updated upstream
import random
import uuid

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet

from chat.models import ChatMessage, ChatSession
from chat.serializers import ChatMessageSerializer, ChatSessionSerializer
from subjects.models import Subject


def _get_guest_id(request):
    return request.headers.get("X-Guest-Id") or str(uuid.uuid4())


def _resolve_subject(subject_id):
    if subject_id:
        subject = Subject.objects.filter(id=subject_id).first()
        if subject:
            return subject
    subject = Subject.objects.first()
    if subject:
        return subject
    return Subject.objects.create(
        subject_code="DEFAULT",
        subject_name="General",
        description="Default subject for chat sessions",
    )


def _get_or_create_session(request):
    user = request.user if request.user and request.user.is_authenticated else None
    guest_id = None if user else _get_guest_id(request)

    session_id = request.data.get("session_id")
    if session_id:
        session = ChatSession.objects.filter(id=session_id, is_active=True).first()
        if session:
            if user and (session.user_id == user.id or user.role == "ADMIN"):
                return session
            if not user and session.user_id is None and session.guest_id == guest_id:
                return session

    subject = _resolve_subject(request.data.get("subject"))

    session = ChatSession.objects.filter(
        user=user,
        guest_id=guest_id,
        is_active=True,
    ).order_by("-updated_at").first()

    if session:
        return session

    return ChatSession.objects.create(
        user=user,
        guest_id=guest_id,
        subject=subject,
        title="Cuộc trò chuyện mới",
    )


class ChatSessionViewSet(ModelViewSet):
    serializer_class = ChatSessionSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = ChatSession.objects.select_related("subject", "user")

        user = self.request.user
        if user and user.is_authenticated:
            if user.role == "ADMIN":
                return queryset
            return queryset.filter(user=user)

        guest_id = self.request.headers.get("X-Guest-Id")
        if not guest_id:
            return queryset.none()
        return queryset.filter(user__isnull=True, guest_id=guest_id)


class ChatMessageViewSet(ModelViewSet):
    serializer_class = ChatMessageSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = ChatMessage.objects.select_related("session", "session__user")

        session_param = self.request.query_params.get("session")
        if session_param:
            queryset = queryset.filter(session_id=session_param)

        user = self.request.user
        if user and user.is_authenticated:
            if user.role == "ADMIN":
                return queryset
            return queryset.filter(session__user=user)

        guest_id = self.request.headers.get("X-Guest-Id")
        if not guest_id:
            return queryset.none()
        return queryset.filter(session__user__isnull=True, session__guest_id=guest_id)


class ChatView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        message_text = request.data.get("message", "").strip()
        if not message_text:
            return Response({"error": "Message cannot be empty."}, status=status.HTTP_400_BAD_REQUEST)

        session = _get_or_create_session(request)

        if session.title in {"Cuộc trò chuyện mới", "New Chat"}:
            session.title = message_text[:40] + ("..." if len(message_text) > 40 else "")
            session.save(update_fields=["title"])

        user_msg = ChatMessage.objects.create(
            session=session,
            sender=ChatMessage.Sender.USER,
            content=message_text,
        )

        bot_content = random.choice([
            f"Tôi đã nhận được câu hỏi của bạn: '{message_text}'. Đây là phản hồi tự động từ hệ thống.",
            f"Cảm ơn bạn đã hỏi. Nội dung bạn gửi: '{message_text}'.",
            f"Tin nhắn của bạn đã được ghi nhận: '{message_text}'.",
        ])

        bot_msg = ChatMessage.objects.create(
            session=session,
            sender=ChatMessage.Sender.BOT,
            content=bot_content,
        )

        return Response(
            {
                "response": bot_content,
                "session_id": session.id,
                "user_message": ChatMessageSerializer(user_msg).data,
                "bot_message": ChatMessageSerializer(bot_msg).data,
            },
            status=status.HTTP_200_OK,
        )
