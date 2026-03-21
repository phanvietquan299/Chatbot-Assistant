from django.urls import include, path
from rest_framework.routers import DefaultRouter

<<<<<<< Updated upstream
from chat.views import ChatMessageViewSet, ChatSessionViewSet
=======
from chat.views import ChatMessageViewSet, ChatSessionViewSet, ChatView
>>>>>>> Stashed changes

router = DefaultRouter()
router.register("sessions", ChatSessionViewSet, basename="chat-session")
router.register("messages", ChatMessageViewSet, basename="chat-message")

urlpatterns = [
<<<<<<< Updated upstream
=======
    path("", ChatView.as_view(), name="chat-api"),
>>>>>>> Stashed changes
    path("", include(router.urls)),
]
