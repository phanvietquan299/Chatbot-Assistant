from rest_framework import serializers

from documents.models import Document


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = [
            "id",
            "subject",
            "uploaded_by",
            "title",
            "description",
            "file_path",
            "file_type",
            "file_size",
            "created_at",
            "updated_at",
            "is_active",
        ]
        read_only_fields = ["id", "uploaded_by", "created_at", "updated_at"]

    def create(self, validated_data):
        validated_data["uploaded_by"] = self.context["request"].user
        return super().create(validated_data)
