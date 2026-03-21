from django.urls import include, path
from rest_framework.routers import DefaultRouter

from chat.views import ChatMessageViewSet, ChatSessionViewSet, ChatView

router = DefaultRouter()
router.register("sessions", ChatSessionViewSet, basename="chat-session")
router.register("messages", ChatMessageViewSet, basename="chat-message")

urlpatterns = [
    path("", ChatView.as_view(), name="chat-api"),
    path("", include(router.urls)),
]
