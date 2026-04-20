from rest_framework import serializers

from chat.models import Quiz, QuizAttempt


class QuizSerializer(serializers.ModelSerializer):
    question_count = serializers.SerializerMethodField()
    subject_name = serializers.CharField(source="subject.subject_name", read_only=True)
    has_attempted = serializers.SerializerMethodField()

    class Meta:
        model = Quiz
        fields = [
            "id",
            "subject",
            "subject_name",
            "title",
            "description",
            "chapter",
            "questions",
            "question_count",
            "has_attempted",
            "is_generated",
            "source_session",
            "created_by",
            "created_at",
            "updated_at",
            "is_active",
        ]
        read_only_fields = [
            "id",
            "question_count",
            "is_generated",
            "source_session",
            "created_by",
            "created_at",
            "updated_at",
        ]

    def get_question_count(self, obj):
        return len(obj.questions or [])

    def get_has_attempted(self, obj):
        annotated_value = getattr(obj, "has_attempted", None)
        if annotated_value is not None:
            return bool(annotated_value)

        request = self.context.get("request")
        if not request or not request.user or not request.user.is_authenticated:
            return False

        return QuizAttempt.objects.filter(quiz=obj, student=request.user).exists()

    def validate_subject(self, value):
        from users.models import User
        request = self.context.get("request")
        if not request or not request.user or not request.user.is_authenticated:
            return value
        user = request.user
        if user.role == User.Role.TEACHER and not user.is_superuser:
            if not value.teachers.filter(id=user.id).exists():
                raise serializers.ValidationError("Teacher can only create quizzes for assigned subjects.")
        return value

    def validate_questions(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("questions must be a list.")

        for index, question in enumerate(value):
            if not isinstance(question, dict):
                raise serializers.ValidationError(f"Question #{index + 1} must be an object.")
            prompt = (question.get("question") or "").strip()
            options = question.get("options") or []
            correct_option = (question.get("correct_option") or "").strip().upper()

            if not prompt:
                raise serializers.ValidationError(f"Question #{index + 1} is missing question text.")
            if not isinstance(options, list) or len(options) < 2:
                raise serializers.ValidationError(f"Question #{index + 1} must have at least 2 options.")
            if correct_option not in {"A", "B", "C", "D"}:
                raise serializers.ValidationError(f"Question #{index + 1} must define correct_option as A/B/C/D.")
        return value


class QuizAttemptSerializer(serializers.ModelSerializer):
    student_email = serializers.EmailField(source="student.email", read_only=True)

    class Meta:
        model = QuizAttempt
        fields = [
            "id",
            "quiz",
            "student",
            "student_email",
            "answers",
            "score",
            "total_questions",
            "started_at",
            "submitted_at",
            "metadata",
        ]
        read_only_fields = ["id", "student_email", "score", "total_questions", "started_at", "submitted_at"]
