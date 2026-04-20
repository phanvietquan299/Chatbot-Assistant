from rest_framework import serializers 

from chat.models import AIModelConfig, ChatMessage, ChatSession, Quiz
from subjects.models import Subject


class ChatSessionSerializer(serializers.ModelSerializer):
    subject = serializers.PrimaryKeyRelatedField(queryset=Subject.objects.all(), required=False, allow_null=True)
    message_count = serializers.IntegerField(read_only=True)
    last_message_at = serializers.DateTimeField(read_only=True, required=False, allow_null=True)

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
            "message_count",
            "last_message_at",
        ]
        read_only_fields = ["id", "user", "created_at", "updated_at"]

    def create(self, validated_data):
        request = self.context["request"]
        if not request.user or not request.user.is_authenticated:
            raise serializers.ValidationError({"detail": "Authentication required."})

        validated_data["user"] = request.user
        return super().create(validated_data)


class ChatMessageSerializer(serializers.ModelSerializer):
    def to_representation(self, instance):
        data = super().to_representation(instance)
        metadata = dict(data.get("metadata") or {})
        quiz_id = metadata.get("quiz_id")

        if quiz_id and not metadata.get("quiz"):
            quiz = Quiz.objects.filter(id=quiz_id, is_active=True).first()
            if quiz:
                from chat.quiz_serializers import QuizSerializer

                metadata["quiz"] = QuizSerializer(quiz, context=self.context).data
                data["metadata"] = metadata

        return data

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


class AIModelConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIModelConfig
        fields = [
            "id",
            "provider",
            "model",
            "temperature",
            "max_tokens",
            "is_active",
            "updated_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "updated_by", "created_at", "updated_at"]

    def validate_temperature(self, value):
        if value < 0 or value > 2:
            raise serializers.ValidationError("temperature must be between 0 and 2.")
        return value

    def validate_max_tokens(self, value):
        if value < 64 or value > 8192:
            raise serializers.ValidationError("max_tokens must be between 64 and 8192.")
        return value
