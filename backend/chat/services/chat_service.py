from chat.models import ChatMessage
from chat.services.llm_provider import LLMProvider

class ChatService:
    @staticmethod
    def send_message(user, session, message):
        # 1. Validate (optional)
        # Xử lí ở viewset, serializer rồi nên service sẽ nhận data đã được validate rồi

        # 2. Lưu user message
        user_msg = ChatMessage.objects.create(
            session=session,
            sender="USER",
            content=message,
            metadata={}
        )

        # 3. Lấy history (để gửi cho LLM - sau này)
        messages = ChatMessage.objects.filter(
            session=session
        ).order_by("created_at", "id")

        # 4. Format lại cho LLM
        history = [
            {"sender": m.sender, "content": m.content}
            for m in messages
        ]

        # 5. Gọi LLM
        reply = LLMProvider.generate_response(history, message)

        # 6. Lưu assistant message
        bot_msg = ChatMessage.objects.create(
            session=session,
            sender="BOT",
            content=reply,
            metadata={"model": "fake"}
        )

        # 7. Return response
        return bot_msg.content