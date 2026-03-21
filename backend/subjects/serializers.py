from rest_framework import serializers
from .models import Subject, SubjectEnrollment


class SubjectSerializer(serializers.ModelSerializer):
    teacher_names = serializers.SerializerMethodField()
    student_count = serializers.SerializerMethodField()

    class Meta:
        model = Subject
        fields = [
            "id",
            "subject_code",
            "subject_name",
            "description",
            "credits",
            "teacher_names",
            "student_count",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_teacher_names(self, obj):
        return list(obj.teachers.values_list("full_name", flat=True))

    def get_student_count(self, obj):
        return obj.subjectenrollment_set.filter(status="ACTIVE").count()


class SubjectEnrollmentSerializer(serializers.ModelSerializer):
    student_email = serializers.EmailField(source="student.email", read_only=True)
    student_name = serializers.CharField(source="student.full_name", read_only=True)
    subject_code = serializers.CharField(source="subject.subject_code", read_only=True)
    subject_name = serializers.CharField(source="subject.subject_name", read_only=True)

    class Meta:
        model = SubjectEnrollment
        fields = [
            "id",
            "subject",
            "subject_code",
            "subject_name",
            "student",
            "student_email",
            "student_name",
            "status",
            "grade",
            "enrolled_date",
            "completed_date",
        ]
        read_only_fields = ["id", "enrolled_date", "completed_date"]
