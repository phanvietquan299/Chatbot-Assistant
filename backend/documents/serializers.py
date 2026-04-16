from rest_framework import serializers

from documents.models import Document
from users.models import User


class DocumentSerializer(serializers.ModelSerializer):
    allowed_extensions = {".pdf", ".docx", ".txt"}

    class Meta:
        model = Document
        fields = [
            "id",
            "subject",
            "uploaded_by",
            "title",
            "description",
            "file",
            "file_path",
            "file_type",
            "file_size",
            "created_at",
            "updated_at",
            "is_active",
        ]
        read_only_fields = ["id", "uploaded_by", "created_at", "updated_at"]

    def validate(self, attrs):
        uploaded_file = attrs.get("file")
        if self.instance is None and not uploaded_file:
            raise serializers.ValidationError({"file": "This field is required."})

        request = self.context.get("request")
        user = getattr(request, "user", None)
        subject = attrs.get("subject") or getattr(self.instance, "subject", None)
        if (
            user
            and user.is_authenticated
            and user.role == user.Role.TEACHER
            and subject
            and not subject.teachers.filter(pk=user.pk).exists()
        ):
            raise serializers.ValidationError(
                {"subject": "You are not assigned to this subject."}
            )

        return attrs

    def validate_file(self, value):
        if value is None:
            return value
        extension = value.name.lower().rsplit(".", 1)
        extension = f".{extension[-1]}" if len(extension) == 2 else ""
        if extension not in self.allowed_extensions:
            raise serializers.ValidationError("Only PDF, DOCX, and TXT files are allowed.")
        return value

    def validate_subject(self, value):
        request = self.context.get("request")
        if not request or not request.user or not request.user.is_authenticated:
            return value

        user = request.user
        if user.role == User.Role.TEACHER and not user.is_superuser:
            if not value.teachers.filter(id=user.id).exists():
                raise serializers.ValidationError("Teacher can only upload documents for assigned subjects.")
        return value

    def create(self, validated_data):
        uploaded_file = validated_data.get("file")
        if uploaded_file:
            validated_data["file_size"] = uploaded_file.size
            validated_data["file_path"] = uploaded_file.name
        validated_data["uploaded_by"] = self.context["request"].user
        return super().create(validated_data)

    def update(self, instance, validated_data):
        uploaded_file = validated_data.get("file")
        if uploaded_file:
            validated_data["file_size"] = uploaded_file.size
            validated_data["file_path"] = uploaded_file.name
        return super().update(instance, validated_data)
