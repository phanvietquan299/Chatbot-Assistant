from django.urls import include, path
from rest_framework.routers import DefaultRouter

from chat.views import (
    AIModelConfigView,
    AdminChatHistoryView,
    AdminQuizResultsView,
    ChatAttachmentParseView,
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
    path("admin/ai-config/", AIModelConfigView.as_view(), name="admin-ai-config"),
    path("admin/chat-history/", AdminChatHistoryView.as_view(), name="admin-chat-history"),
    path("admin/quiz-results/", AdminQuizResultsView.as_view(), name="admin-quiz-results"),
    path("attachments/parse/", ChatAttachmentParseView.as_view(), name="chat-attachment-parse"),
    path("handle_flow/", HandleChatFlowViewSet.as_view({"post": "create"}), name="handle-chat-flow"),
    path("handle_flow_stream/", HandleChatStreamView.as_view(), name="handle-chat-flow-stream"),
    path("vector_db/manage/", VectorDBManagementView.as_view(), name="vector_db-manage"),
    path("", include(router.urls)),
]
