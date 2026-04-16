from rest_framework import serializers 

from chat.models import ChatMessage, ChatSession
from subjects.models import Subject


class ChatSessionSerializer(serializers.ModelSerializer):
    subject = serializers.PrimaryKeyRelatedField(queryset=Subject.objects.all(), required=False, allow_null=True)

    class Meta:
        model = ChatSession
        fields = [
            "id",
            "user",
            "subject",
            "title",
            "created_at",
            "updated_at",
            "is_active",
        ]
        read_only_fields = ["id", "user", "created_at", "updated_at"]

    def create(self, validated_data):
        request = self.context["request"]
        if not request.user or not request.user.is_authenticated:
            raise serializers.ValidationError({"detail": "Authentication required."})

        validated_data["user"] = request.user
        return super().create(validated_data)


class ChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatMessage
        fields = ["id", "session", "sender", "content", "metadata", "created_at"]
        read_only_fields = ["id", "sender", "created_at"]

    def validate_session(self, value):
        request = self.context["request"]
        if not request.user or not request.user.is_authenticated:
            raise serializers.ValidationError("Authentication required.")

        if value.user_id != request.user.id:
            raise serializers.ValidationError("You do not have access to this chat session.")
        return value

    def create(self, validated_data):
        validated_data["sender"] = ChatMessage.Sender.USER
        return super().create(validated_data)
