from django.urls import include, path
from rest_framework.routers import DefaultRouter

from chat.views import (
    ChatMessageViewSet,
    QuizViewSet,
    ChatSessionViewSet,
    HandleChatFlowViewSet,
    HandleChatStreamView,
    VectorDBManagementView,
)

router = DefaultRouter()
router.register("sessions", ChatSessionViewSet, basename="chat-session")
router.register("messages", ChatMessageViewSet, basename="chat-message")
router.register("quizzes", QuizViewSet, basename="chat-quiz")

urlpatterns = [
    path("handle-flow/", HandleChatFlowViewSet.as_view({"post": "create"}), name="handle-chat-flow"),
    path("handle-flow-stream/", HandleChatStreamView.as_view(), name="handle-chat-flow-stream"),
    path("vector-db/manage/", VectorDBManagementView.as_view(), name="vector-db-manage"),
    path("", include(router.urls)),
]
