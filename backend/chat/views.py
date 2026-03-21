from rest_framework.permissions import AllowAny
from rest_framework.viewsets import ModelViewSet
from rest_framework.response import Response
from .services.chat_service import ChatService

from chat.models import ChatMessage, ChatSession
from chat.serializers import ChatMessageSerializer, ChatSessionSerializer


class ChatSessionViewSet(ModelViewSet):
    serializer_class = ChatSessionSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = ChatSession.objects.select_related("subject", "user")
        if self.request.user and self.request.user.is_authenticated:
            return queryset.filter(user=self.request.user).order_by("id")

        guest_id = self.request.headers.get("X-Guest-Id")
        if not guest_id:
            return queryset.none()
        return queryset.filter(user__isnull=True, guest_id=guest_id).order_by("id")
    

class ChatMessageViewSet(ModelViewSet):
    serializer_class = ChatMessageSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = ChatMessage.objects.select_related("session", "session__user")
        session_id = self.request.query_params.get('session_id')
        
        if session_id: # lấy messages theo session_id ( /api/chat/messages/?session_id=123 )
            queryset = queryset.filter(session_id=session_id).order_by("id")
            
        if self.request.user and self.request.user.is_authenticated:
            return queryset.filter(session__user=self.request.user).order_by("id")

        guest_id = self.request.headers.get("X-Guest-Id")
        if not guest_id:
            return queryset.none()
        return queryset.filter(session__user__isnull=True, session__guest_id=guest_id).order_by("id")
   
# ViewSet này cho phép gửi message và nhận response trong 1 request (dùng cho frontend để tránh phải gọi nhiều API)
# Lưu ý: nó chỉ cho phép gửi message mới với session đã tồn tại. Chưa hỗ trợ tạo session mới (sẽ làm sau)
# Endpoint: POST /api/chat/handle-flow/ { "session_id": 123, "message": "Hello" }
class HandleChatFlowViewSet(ModelViewSet):
    permission_classes = [AllowAny]
    
    def create(self, request, *args, **kwargs):
        session_list = ChatSession.objects.filter(user=request.user) if request.user and request.user.is_authenticated else ChatSession.objects.filter(user__isnull=True, guest_id=request.headers.get("X-Guest-Id"))

        # 1. Validate data
        session_id = request.data.get("session_id")
        message = request.data.get("message")
        
        if not session_id or not message:
            return Response({"error": "session_id and message are required"}, status=400)
        
        if session_id not in session_list.values_list("id", flat=True):
            return Response({"error": "This session does not belong to you"}, status=400)
        
        try:
            session = ChatSession.objects.get(id=session_id)
        except ChatSession.DoesNotExist:
            return Response({"error": "Chat session not found"}, status=404)
        
        # 2. Call service
        reply = ChatService.send_message(request.user if request.user.is_authenticated else None, session, message)
        
        # 3. Return response
        return Response({"reply": reply}) 
