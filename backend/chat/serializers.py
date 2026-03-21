<<<<<<< Updated upstream
from rest_framework import serializers 
=======
from rest_framework import serializers
>>>>>>> Stashed changes

from chat.models import ChatMessage, ChatSession


class ChatSessionSerializer(serializers.ModelSerializer):
<<<<<<< Updated upstream
=======
    subject_detail = serializers.SerializerMethodField()
    user_detail = serializers.SerializerMethodField()
    message_count = serializers.SerializerMethodField()

>>>>>>> Stashed changes
    class Meta:
        model = ChatSession
        fields = [
            "id",
            "user",
<<<<<<< Updated upstream
            "guest_id",
            "subject",
=======
            "user_detail",
            "guest_id",
            "subject",
            "subject_detail",
>>>>>>> Stashed changes
            "title",
            "created_at",
            "updated_at",
            "is_active",
<<<<<<< Updated upstream
        ]
        read_only_fields = ["id", "user", "guest_id", "created_at", "updated_at"]

=======
            "message_count",
        ]
        read_only_fields = ["id", "user", "guest_id", "created_at", "updated_at", "message_count"]

    def get_subject_detail(self, obj):
        if not obj.subject:
            return None
        return {
            "id": obj.subject.id,
            "subject_code": obj.subject.subject_code,
            "subject_name": obj.subject.subject_name,
        }

    def get_user_detail(self, obj):
        if not obj.user:
            return None
        return {
            "id": obj.user.id,
            "email": obj.user.email,
            "full_name": obj.user.full_name,
            "role": obj.user.role,
        }

    def get_message_count(self, obj):
        return obj.messages.count()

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
            if value.user_id != request.user.id and request.user.role != "ADMIN":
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
