from django.urls import include, path
from rest_framework.routers import DefaultRouter

from chat.views import ChatMessageViewSet, ChatSessionViewSet

router = DefaultRouter()
router.register("sessions", ChatSessionViewSet, basename="chat-session")
router.register("messages", ChatMessageViewSet, basename="chat-message")

urlpatterns = [
    path("", include(router.urls)),
]
