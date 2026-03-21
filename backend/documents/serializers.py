from rest_framework import serializers
<<<<<<< Updated upstream

=======
>>>>>>> Stashed changes
from documents.models import Document


class DocumentSerializer(serializers.ModelSerializer):
<<<<<<< Updated upstream
=======
    subject_detail = serializers.SerializerMethodField()
    subject_id = serializers.IntegerField(write_only=True, required=False)
    uploaded_by_detail = serializers.SerializerMethodField()
    file_url = serializers.SerializerMethodField()

>>>>>>> Stashed changes
    class Meta:
        model = Document
        fields = [
            "id",
            "subject",
<<<<<<< Updated upstream
            "uploaded_by",
            "title",
            "description",
            "file_path",
=======
            "subject_id",
            "subject_detail",
            "uploaded_by",
            "uploaded_by_detail",
            "title",
            "description",
            "file",
            "file_url",
>>>>>>> Stashed changes
            "file_type",
            "file_size",
            "created_at",
            "updated_at",
            "is_active",
        ]
<<<<<<< Updated upstream
        read_only_fields = ["id", "uploaded_by", "created_at", "updated_at"]

    def create(self, validated_data):
        validated_data["uploaded_by"] = self.context["request"].user
        return super().create(validated_data)
=======
        read_only_fields = [
            "id", "uploaded_by", "created_at", "updated_at",
            "subject_detail", "uploaded_by_detail", "file_url",
        ]

    def get_subject_detail(self, obj):
        if not obj.subject:
            return None
        return {
            "id": obj.subject.id,
            "subject_code": obj.subject.subject_code,
            "subject_name": obj.subject.subject_name,
        }

    def get_uploaded_by_detail(self, obj):
        if not obj.uploaded_by:
            return None
        return {
            "id": obj.uploaded_by.id,
            "email": obj.uploaded_by.email,
            "full_name": obj.uploaded_by.full_name,
            "role": obj.uploaded_by.role,
        }

    def get_file_url(self, obj):
        if obj.file:
            request = self.context.get("request")
            if request:
                return request.build_absolute_uri(obj.file.url)
            return obj.file.url
        return None

    def create(self, validated_data):
        from subjects.models import Subject
        subject_id = validated_data.pop("subject_id", None)
        if subject_id:
            validated_data["subject"] = Subject.objects.get(id=subject_id)
        if not validated_data.get("uploaded_by"):
            validated_data["uploaded_by"] = self.context["request"].user
        return super().create(validated_data)

    def update(self, instance, validated_data):
        from subjects.models import Subject
        subject_id = validated_data.pop("subject_id", None)
        if subject_id:
            validated_data["subject"] = Subject.objects.get(id=subject_id)
        return super().update(instance, validated_data)
>>>>>>> Stashed changes
