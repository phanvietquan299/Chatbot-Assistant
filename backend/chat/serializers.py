from rest_framework import serializers 

from chat.models import ChatMessage, ChatSession


class ChatSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatSession
        fields = [
            "id",
            "user",
            "guest_id",
            "subject",
            "title",
            "created_at",
            "updated_at",
            "is_active",
        ]
        read_only_fields = ["id", "user", "guest_id", "created_at", "updated_at"]

    def create(self, validated_data):
        request = self.context["request"]
        if request.user and request.user.is_authenticated:
            validated_data["user"] = request.user
        else:
            guest_id = request.headers.get("X-Guest-Id")
            if not guest_id:
                raise serializers.ValidationError(
                    {"guest_id": "X-Guest-Id header is required for guest chat."}
                )
            validated_data["guest_id"] = guest_id
        return super().create(validated_data)


class ChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatMessage
        fields = ["id", "session", "sender", "content", "metadata", "created_at"]
        read_only_fields = ["id", "sender", "created_at"]

    def validate_session(self, value):
        request = self.context["request"]
        if request.user and request.user.is_authenticated:
            if value.user_id != request.user.id:
                raise serializers.ValidationError("You do not have access to this chat session.")
            return value

        guest_id = request.headers.get("X-Guest-Id")
        if not guest_id:
            raise serializers.ValidationError("X-Guest-Id header is required for guest chat.")
        if value.user_id is not None or value.guest_id != guest_id:
            raise serializers.ValidationError("You do not have access to this chat session.")
        return value

    def create(self, validated_data):
        validated_data["sender"] = ChatMessage.Sender.USER
        return super().create(validated_data)
