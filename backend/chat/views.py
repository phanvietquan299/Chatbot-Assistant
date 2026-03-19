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
