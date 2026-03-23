from rest_framework.permissions import AllowAny
from rest_framework.viewsets import ModelViewSet
from rest_framework.response import Response
from .services.chat_service import ChatService

from chat.models import ChatMessage, ChatSession
from chat.serializers import ChatMessageSerializer, ChatSessionSerializer
from subjects.models import Subject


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
# Hỗ trợ tạo session mới nếu không có session_id
# Endpoint: POST /api/chat/handle-flow/ { "session_id": 123, "message": "Hello" } hoặc { "message": "Hello", "subject_code": "..." } để tạo session mới
class HandleChatFlowViewSet(ModelViewSet):
    permission_classes = [AllowAny]
    
    def create(self, request, *args, **kwargs):  
        # 1. Validate data
        session_id = request.data.get("session_id")
        message = request.data.get("message")
        
        if not message:
            return Response({"error": "message is required"}, status=400)
        
        session = None
        if session_id:
            # kiểm tra session_id có tồn tại và thuộc về user/guest không
            session_list = ChatSession.objects.filter(user=request.user) if request.user and request.user.is_authenticated else ChatSession.objects.filter(user__isnull=True, guest_id=request.headers.get("X-Guest-Id"))
            if session_id not in session_list.values_list("id", flat=True):
                return Response({"error": "This session does not belong to you"}, status=400)
            
             # Kiểm tra session_id có tồn tại trong database không
            try:
                session = ChatSession.objects.get(id=session_id)
            except ChatSession.DoesNotExist:
                return Response({"error": "Chat session not found"}, status=404)
            
        # Case không có session_id hoặc session_id không hợp lệ => tạo session mới
        else:    
            # tạo và lấy subject mặc định (ví dụ CS101) hoặc subject đầu tiên
            subject_code = request.data.get("subject_code")
            if not subject_code:
                return Response({"error": "subject_code is required when creating new chat session"}, status=400)
            
            # chưa handle trường hợp subject_code không thuộc về user/guest thực hiện chat

            # Kiểm tra subject_code có tồn tại không
            subject = Subject.objects.filter(subject_code=subject_code).first()
            if not subject:
                return Response({"error": "Subject not found"}, status=404)
            session_data = {
                'subject': subject,
                'title': message[:10] + "..." if len(message) > 10 else message  # Sử dụng 10 ký tự đầu của message làm title
            }
            
            if request.user and request.user.is_authenticated:
                session_data['user'] = request.user
            else:
                guest_id = request.headers.get("X-Guest-Id")
                if not guest_id:
                    return Response({"error": "X-Guest-Id header is required for guest chat"}, status=400)
                session_data['guest_id'] = guest_id
            
            # Tạo và lưu session vào DB
            session = ChatSession.objects.create(**session_data)

        # 2. Call service
        reply = ChatService.send_message(request.user if request.user.is_authenticated else None, session, message)
        
        # 3. Return response
        response_data = {"reply": reply}
        if not session_id:  # If new session was created, return session_id
            response_data["session_id"] = session.id
            response_data["session_title"] = session.title
        
        return Response(response_data) 
