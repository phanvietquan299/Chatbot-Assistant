from rest_framework import serializers

from subjects.models import Subject, SubjectEnrollment
from users.models import User


class SubjectSerializer(serializers.ModelSerializer):
    teachers = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=User.objects.filter(role=User.Role.TEACHER, is_active=True),
        required=False,
    )
    active_students_count = serializers.SerializerMethodField()

    class Meta:
        model = Subject
        fields = [
            "id",
            "subject_code",
            "subject_name",
            "description",
            "credits",
            "is_active",
            "teachers",
            "active_students_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "active_students_count"]

    def get_active_students_count(self, obj):
        return obj.get_active_students_count()


class SubjectEnrollmentSerializer(serializers.ModelSerializer):
    student_detail = serializers.SerializerMethodField()
    subject_detail = serializers.SerializerMethodField()

    class Meta:
        model = SubjectEnrollment
        fields = [
            "id",
            "subject",
            "student",
            "student_detail",
            "subject_detail",
            "status",
            "grade",
            "enrolled_date",
            "completed_date",
        ]
        read_only_fields = ["id", "enrolled_date"]

    def get_student_detail(self, obj):
        if not obj.student:
            return None
        return {
            "id": obj.student.id,
            "email": obj.student.email,
            "full_name": obj.student.full_name,
            "role": obj.student.role,
        }

    def get_subject_detail(self, obj):
        if not obj.subject:
            return None
        return {
            "id": obj.subject.id,
            "subject_code": obj.subject.subject_code,
            "subject_name": obj.subject.subject_name,
            "credits": obj.subject.credits,
        }

    def validate_student(self, value):
        if value.role != User.Role.STUDENT:
            raise serializers.ValidationError("Only student users can be enrolled.")
        return value


class ExcelImportSerializer(serializers.Serializer):
    file = serializers.FileField()

    def validate_file(self, value):
        if not value.name.lower().endswith(".xlsx"):
            raise serializers.ValidationError("Only .xlsx files are supported.")
        return value
