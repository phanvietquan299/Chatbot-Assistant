from rest_framework import serializers

from subjects.models import ExamSchedule, Subject, SubjectEnrollment
from users.models import User


class SubjectSerializer(serializers.ModelSerializer):
    teachers = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=User.objects.filter(role=User.Role.TEACHER, is_active=True),
        required=False,
    )
    active_students_count = serializers.SerializerMethodField()
    teachers_detail = serializers.SerializerMethodField()

    class Meta:
        model = Subject
        fields = [
            "id",
            "subject_code",
            "subject_name",
            "description",
            "credits",
            "status",
            "academic_year",
            "semester",
            "start_date",
            "end_date",
            "lifecycle_status",
            "is_active",
            "teachers",
            "teachers_detail",
            "active_students_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "active_students_count", "teachers_detail"]

    def get_active_students_count(self, obj):
        return obj.get_active_students_count()

    def get_teachers_detail(self, obj):
        return [
            {"id": t.id, "email": t.email, "full_name": t.full_name, "role": t.role}
            for t in obj.teachers.filter(is_active=True)
        ]


class SubjectEnrollmentSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.full_name", read_only=True, default="")
    student_email = serializers.CharField(source="student.email", read_only=True, default="")
    subject_name = serializers.CharField(source="subject.subject_name", read_only=True, default="")
    subject_code = serializers.CharField(source="subject.subject_code", read_only=True, default="")
    credits = serializers.IntegerField(source="subject.credits", read_only=True, default=None)

    class Meta:
        model = SubjectEnrollment
        fields = [
            "id",
            "subject",
            "subject_name",
            "subject_code",
            "credits",
            "student",
            "student_name",
            "student_email",
            "status",
            "grade",
            "enrolled_date",
            "completed_date",
        ]
        read_only_fields = ["id", "enrolled_date", "student_name", "student_email", "subject_name"]

    def validate_student(self, value):
        if value.role != User.Role.STUDENT:
            raise serializers.ValidationError("Only student users can be enrolled.")
        return value


class SubjectMembershipSerializer(serializers.Serializer):
    email = serializers.EmailField()
    role = serializers.CharField()
    status = serializers.CharField(required=False, default=SubjectEnrollment.EnrollmentStatus.ACTIVE)

    def validate_email(self, value):
        return value.strip().lower()

    def validate_role(self, value):
        normalized = value.strip().upper()
        if normalized not in {User.Role.STUDENT, User.Role.TEACHER}:
            raise serializers.ValidationError("Role must be student or teacher.")
        return normalized

    def validate_status(self, value):
        normalized = value.strip().upper()
        valid_statuses = {choice[0] for choice in SubjectEnrollment.EnrollmentStatus.choices}
        if normalized not in valid_statuses:
            raise serializers.ValidationError("Invalid enrollment status.")
        return normalized


class ExcelImportSerializer(serializers.Serializer):
    file = serializers.FileField()

    def validate_file(self, value):
        if not (value.name.lower().endswith(".xlsx") or value.name.lower().endswith(".csv")):
            raise serializers.ValidationError("Only .xlsx and .csv files are supported.")
        return value


class SubjectImportRowSerializer(serializers.Serializer):
    subject_code = serializers.CharField(max_length=20)
    subject_name = serializers.CharField(max_length=255)
    credits = serializers.IntegerField(required=False, default=3, min_value=1, max_value=6)
    description = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    teacher_emails = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    is_active = serializers.BooleanField(required=False, default=True)

    def validate_subject_code(self, value):
        cleaned = value.strip().upper()
        if not cleaned:
            raise serializers.ValidationError("Subject code is required.")
        return cleaned

    def validate_subject_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Subject name is required.")
        return cleaned

    def validate_teacher_emails(self, value):
        if value in (None, ""):
            return ""
        return str(value).strip()


class SubjectImportSerializer(serializers.Serializer):
    subjects = SubjectImportRowSerializer(many=True, allow_empty=False)

    def validate_subjects(self, value):
        seen = set()
        duplicates = []
        for index, row in enumerate(value, start=1):
            subject_code = row["subject_code"]
            if subject_code in seen:
                duplicates.append({"row": index, "subject_code": subject_code})
            seen.add(subject_code)

        if duplicates:
            raise serializers.ValidationError({"duplicate_subject_codes": duplicates})

        return value


class ExamScheduleSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExamSchedule
        fields = [
            "id",
            "subject",
            "title",
            "exam_type",
            "exam_date",
            "start_time",
            "end_time",
            "room",
            "notes",
            "created_by",
            "created_at",
            "updated_at",
            "is_active",
        ]
        read_only_fields = ["id", "created_by", "created_at", "updated_at"]

    def validate(self, attrs):
        start = attrs.get("start_time") or getattr(self.instance, "start_time", None)
        end = attrs.get("end_time") or getattr(self.instance, "end_time", None)
        if start and end and start >= end:
            raise serializers.ValidationError({"end_time": "end_time must be after start_time."})
        return attrs
