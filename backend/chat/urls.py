from django.urls import include, path
from rest_framework.routers import DefaultRouter

from chat.views import ChatMessageViewSet, ChatSessionViewSet, HandleChatFlowViewSet

router = DefaultRouter()
router.register("sessions", ChatSessionViewSet, basename="chat-session")
router.register("messages", ChatMessageViewSet, basename="chat-message")

urlpatterns = [
    path("handle-flow/", HandleChatFlowViewSet.as_view({"post": "create"}), name="handle-chat-flow"),
    path("", include(router.urls)),
]
