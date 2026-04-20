from django.db import transaction
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import action
from rest_framework.viewsets import ModelViewSet

from subjects.models import ExamSchedule, Subject, SubjectEnrollment
from subjects.serializers import (
    ExamScheduleSerializer,
    ExcelImportSerializer,
    SubjectImportSerializer,
    SubjectEnrollmentSerializer,
    SubjectMembershipSerializer,
    SubjectSerializer,
)
from users.models import User
from users.permissions import IsAdmin, IsAdminOrTeacher


class SubjectViewHealthCheck(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"message": "Subject API is healthy"}, status=status.HTTP_200_OK)


class SubjectViewSet(ModelViewSet):
    queryset = Subject.objects.prefetch_related("teachers").all().order_by("subject_code")
    serializer_class = SubjectSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action == "import_excel":
            return [IsAuthenticated(), IsAdmin()]
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAuthenticated(), IsAdminOrTeacher()]
        return [permission() for permission in self.permission_classes]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user.is_superuser or user.role == User.Role.ADMIN:
            return queryset
        if user.role == User.Role.TEACHER:
            return queryset.filter(teachers=user)
        return Subject.objects.none()

    @action(detail=True, methods=["get"], permission_classes=[IsAuthenticated], url_path="students")
    def list_students(self, request, pk=None):
        subject = self.get_object()
        enrollments = SubjectEnrollment.objects.filter(subject=subject).select_related("student")
        students = [
            {
                "id": e.student.id,
                "email": e.student.email,
                "full_name": e.student.full_name,
                "enrolled_at": e.enrolled_date.isoformat() if e.enrolled_date else None,
            }
            for e in enrollments
        ]
        return Response(students, status=status.HTTP_200_OK)

    # Đã test thành công với file Excel mẫu
    @action(detail=False, methods=["post"], permission_classes=[IsAuthenticated, IsAdmin], url_path="import-excel")
    def import_excel(self, request):
        import csv
        import io

        serializer = ExcelImportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        uploaded_file = serializer.validated_data["file"]

        file_name = uploaded_file.name.lower()

        if file_name.endswith(".csv"):
            try:
                text = uploaded_file.read().decode("utf-8-sig")
            except Exception:
                return Response(
                    {"error": "Unable to decode CSV file as UTF-8."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            reader = csv.DictReader(io.StringIO(text))
            if not reader.fieldnames:
                return Response({"error": "CSV header is missing."}, status=status.HTTP_400_BAD_REQUEST)

            rows = []
            for line_no, raw_row in enumerate(reader, start=2):
                row = {str(k).strip().lower(): v for k, v in raw_row.items()}
                row["_line"] = line_no
                rows.append(row)

            if not rows:
                return Response({"error": "CSV has no data rows."}, status=status.HTTP_400_BAD_REQUEST)

            imported = 0
            errors = []

            with transaction.atomic():
                for row in rows:
                    line_no = row.get("_line", "?")
                    subject_code = str(row.get("subject_code", "") or "").strip().upper()
                    subject_name = str(row.get("subject_name", "") or "").strip()
                    if not subject_code or not subject_name:
                        errors.append(f"Row {line_no}: subject_code and subject_name are required.")
                        continue

                    try:
                        credits_value = int(row.get("credits") or 3)
                    except (TypeError, ValueError):
                        errors.append(f"Row {line_no}: credits must be a number.")
                        continue

                    is_active = self._to_bool(row.get("is_active"), default=True)
                    subject, _ = Subject.objects.update_or_create(
                        subject_code=subject_code,
                        defaults={
                            "subject_name": subject_name,
                            "description": str(row.get("description", "") or "").strip(),
                            "credits": credits_value,
                            "status": Subject.SubjectStatus.OPEN if is_active else Subject.SubjectStatus.CLOSE,
                            "is_active": is_active,
                        },
                    )

                    teacher_emails = str(row.get("teacher_emails", "") or "").strip()
                    if teacher_emails:
                        emails = [item.strip().lower() for item in teacher_emails.split(",") if item and item.strip()]
                        teachers = User.objects.filter(role=User.Role.TEACHER, email__in=emails, is_active=True)
                        subject.teachers.set(teachers)

                    imported += 1

            return Response(
                {
                    "message": "CSV import completed.",
                    "imported": {
                        "subjects": imported,
                        "teachers": 0,
                        "students": 0,
                        "enrollments": 0,
                    },
                    "errors": errors[:30],
                },
                status=status.HTTP_200_OK,
            )

        try:
            from openpyxl import load_workbook
        except ImportError:
            return Response(
                {"error": "openpyxl is required to import Excel files."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        try:
            workbook = load_workbook(uploaded_file, data_only=True)
        except Exception:
            return Response(
                {"error": "Invalid Excel file format."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        counters = {"teachers": 0, "students": 0, "subjects": 0, "enrollments": 0}
        try:
            with transaction.atomic():
                counters["teachers"] = self._import_users(workbook, "teachers", User.Role.TEACHER)
                counters["students"] = self._import_users(workbook, "students", User.Role.STUDENT)
                counters["subjects"] = self._import_subjects(workbook)
                counters["enrollments"] = self._import_enrollments(workbook)
        # Bắt lỗi lỗi cụ thể để trả về thông báo rõ ràng hơn
        except ValueError as e:
            return Response(
                {"error": f"An error occurred during import: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        # Bắt lỗi chung (khong ngờ) để tránh crash và trả về thông báo lỗi
        except Exception as e:
            return Response(
                {"error": f"An unexpected error occurred: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {"message": "Excel import completed successfully.", "imported": counters},
            status=status.HTTP_200_OK,
        )

    @action(detail=False, methods=["post"], permission_classes=[IsAuthenticated, IsAdmin], url_path="import-subjects")
    def import_subjects(self, request):
        uploaded_file = request.FILES.get("file")
        if uploaded_file:
            serializer = ExcelImportSerializer(data={"file": uploaded_file})
            serializer.is_valid(raise_exception=True)
            return self.import_excel(request)

        serializer = SubjectImportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        imported = 0
        try:
            with transaction.atomic():
                for row in serializer.validated_data["subjects"]:
                    teacher_emails = row.pop("teacher_emails", "") or ""
                    row["status"] = Subject.SubjectStatus.OPEN if row.get("is_active", True) else Subject.SubjectStatus.CLOSE
                    subject_code = row["subject_code"]
                    subject, _ = Subject.objects.update_or_create(
                        subject_code=subject_code,
                        defaults=row,
                    )

                    if teacher_emails.strip():
                        emails = [item.strip().lower() for item in teacher_emails.split(",") if item and item.strip()]
                        teachers = User.objects.filter(role=User.Role.TEACHER, email__in=emails, is_active=True)
                        subject.teachers.set(teachers)

                    imported += 1
        except Exception as error:
            return Response(
                {"error": f"Unable to import subjects: {error}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {"message": f"Imported {imported} subjects successfully.", "imported": imported},
            status=status.HTTP_200_OK,
        )

    def perform_create(self, serializer):
        user = self.request.user
        requested_status = serializer.validated_data.get("status", Subject.SubjectStatus.OPEN)
        if requested_status != Subject.SubjectStatus.OPEN and not user.is_admin:
            raise ValidationError({"status": "Only admins can create a non-open subject."})
        serializer.save()

    def perform_update(self, serializer):
        user = self.request.user
        next_status = serializer.validated_data.get("status", serializer.instance.status)
        if next_status != serializer.instance.status and not user.is_admin:
            raise ValidationError({"status": "Only admins can change subject status."})
        serializer.save()

    @action(detail=True, methods=["post"], permission_classes=[IsAuthenticated, IsAdminOrTeacher], url_path="add-user")
    def add_user(self, request, pk=None):
        serializer = SubjectMembershipSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        subject = self.get_object()
        email = serializer.validated_data["email"]
        role = serializer.validated_data["role"]
        status_value = serializer.validated_data.get("status", SubjectEnrollment.EnrollmentStatus.ACTIVE)

        user = User.objects.filter(email=email, is_active=True).first()
        if not user:
            return Response({"error": "User not found."}, status=status.HTTP_404_NOT_FOUND)

        if role == User.Role.TEACHER:
            if not request.user.is_admin:
                return Response(
                    {"error": "Only admins can assign teachers to a subject."},
                    status=status.HTTP_403_FORBIDDEN,
                )
            if user.role != User.Role.TEACHER:
                return Response(
                    {"error": "Selected user is not a teacher."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            subject.teachers.add(user)
            return Response(
                {"message": f"{user.email} was assigned as a teacher for {subject.subject_code}."},
                status=status.HTTP_200_OK,
            )

        if request.user.role == User.Role.TEACHER and not request.user.is_superuser:
            if not subject.teachers.filter(id=request.user.id).exists():
                return Response(
                    {"error": "Teacher can only add students to assigned subjects."},
                    status=status.HTTP_403_FORBIDDEN,
                )

        if user.role != User.Role.STUDENT:
            return Response(
                {"error": "Selected user is not a student."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        enrollment, created = SubjectEnrollment.objects.update_or_create(
            subject=subject,
            student=user,
            defaults={
                "status": status_value,
                "grade": None,
            },
        )

        if status_value == SubjectEnrollment.EnrollmentStatus.COMPLETED and enrollment.completed_date is None:
            from django.utils import timezone

            enrollment.completed_date = timezone.now()
            enrollment.save(update_fields=["completed_date"])

        return Response(
            {
                "message": (
                    f"{user.email} was added to {subject.subject_code}."
                    if created
                    else f"{user.email} membership was updated for {subject.subject_code}."
                ),
                "enrollment": SubjectEnrollmentSerializer(enrollment).data,
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=["delete"], permission_classes=[IsAuthenticated, IsAdminOrTeacher], url_path="remove-user")
    def remove_user(self, request, pk=None):
        subject = self.get_object()
        enrollment_id = request.query_params.get("enrollment_id") or request.data.get("enrollment_id")
        student_id = request.query_params.get("student_id") or request.data.get("student_id")

        enrollment = None
        if enrollment_id:
            enrollment = subject.enrollments.filter(id=enrollment_id).select_related("student").first()
        elif student_id:
            enrollment = subject.enrollments.filter(student_id=student_id).select_related("student").first()

        if not enrollment:
            return Response({"error": "Enrollment not found."}, status=status.HTTP_404_NOT_FOUND)

        if request.user.role == User.Role.TEACHER and not request.user.is_superuser:
            if not subject.teachers.filter(id=request.user.id).exists():
                return Response(
                    {"error": "Teacher can only remove students from assigned subjects."},
                    status=status.HTTP_403_FORBIDDEN,
                )

        student_email = enrollment.student.email
        enrollment.delete()
        return Response(
            {"message": f"{student_email} was removed from {subject.subject_code}."},
            status=status.HTTP_200_OK,
        )

    def _worksheet_to_rows(self, workbook, sheet_name):
        sheet = workbook[sheet_name]
        rows = list(sheet.iter_rows(values_only=True))
        if not rows:
            return []
        headers = [str(item).strip() if item else "" for item in rows[0]]
        result = []
        for values in rows[1:]:
            if not values or all(value in (None, "") for value in values):
                continue
            row = {}
            for index, header in enumerate(headers):
                if not header:
                    continue
                row[header] = values[index] if index < len(values) else None
            result.append(row)
        return result

    def _to_bool(self, value, default=True):
        if value is None:
            return default
        if isinstance(value, bool):
            return value
        return str(value).strip().lower() in {"1", "true", "yes", "y"}

    def _import_users(self, workbook, sheet_name, role):
        if sheet_name not in workbook.sheetnames:
            return 0
        rows = self._worksheet_to_rows(workbook, sheet_name)
        count = 0
        for row in rows:
            email = str(row.get("email", "")).strip().lower()
            if not email:
                continue
            defaults = {
                "full_name": str(row.get("full_name", "") or "").strip(),
                "phone": str(row.get("phone", "") or "").strip(),
                "bio": str(row.get("bio", "") or "").strip(),
                "role": role,
                "is_active": self._to_bool(row.get("is_active"), default=True),
            }
            user, created = User.objects.get_or_create(email=email, defaults=defaults)
            if not created:
                for key, value in defaults.items():
                    setattr(user, key, value)
            password = row.get("password")
            if created:
                user.set_password(str(password).strip() if password else "ChangeMe123!")
            elif password:
                user.set_password(str(password).strip())
            user.save()
            count += 1
        return count

    def _import_subjects(self, workbook):
        if "subjects" not in workbook.sheetnames:
            return 0
        rows = self._worksheet_to_rows(workbook, "subjects")
        count = 0
        for row in rows:
            subject_code = str(row.get("subject_code", "")).strip()
            subject_name = str(row.get("subject_name", "")).strip()
            if not subject_code or not subject_name:
                continue
            try:
                credits_value = int(row.get("credits") or 3)
            except (TypeError, ValueError):
                credits_value = 3
            defaults = {
                "subject_name": subject_name,
                "description": str(row.get("description", "") or "").strip(),
                "credits": credits_value,
                "status": Subject.SubjectStatus.OPEN if self._to_bool(row.get("is_active"), default=True) else Subject.SubjectStatus.CLOSE,
                "is_active": self._to_bool(row.get("is_active"), default=True),
            }
            subject, _ = Subject.objects.update_or_create(subject_code=subject_code, defaults=defaults)

            teacher_emails = str(row.get("teacher_emails", "") or "").strip()
            if teacher_emails:
                emails = [item.strip().lower() for item in teacher_emails.split(",") if item and item.strip()]
                teachers = User.objects.filter(role=User.Role.TEACHER, email__in=emails, is_active=True)
                subject.teachers.set(teachers)
            count += 1
        return count

    def _import_enrollments(self, workbook):
        if "enrollments" not in workbook.sheetnames:
            return 0
        rows = self._worksheet_to_rows(workbook, "enrollments")
        count = 0
        valid_statuses = {choice[0] for choice in SubjectEnrollment.EnrollmentStatus.choices}
        for row in rows:
            subject_code = str(row.get("subject_code", "")).strip()
            student_email = str(row.get("student_email", "")).strip().lower()
            if not subject_code or not student_email:
                continue
            subject = Subject.objects.filter(subject_code=subject_code).first()
            student = User.objects.filter(email=student_email, role=User.Role.STUDENT).first()
            if not subject or not student:
                continue
            status_value = str(row.get("status", SubjectEnrollment.EnrollmentStatus.ACTIVE)).strip().upper()
            if status_value not in valid_statuses:
                status_value = SubjectEnrollment.EnrollmentStatus.ACTIVE
            grade = row.get("grade")
            if grade in ("", None):
                grade = None
            enrollment, _ = SubjectEnrollment.objects.update_or_create(
                subject=subject,
                student=student,
                defaults={"status": status_value, "grade": grade},
            )
            if status_value == SubjectEnrollment.EnrollmentStatus.COMPLETED and enrollment.completed_date is None:
                from django.utils import timezone

                enrollment.completed_date = timezone.now()
                enrollment.save(update_fields=["completed_date"])
            count += 1
        return count


class SubjectEnrollmentViewSet(ModelViewSet):
    queryset = (
        SubjectEnrollment.objects.select_related("subject", "student")
        .all()
        .order_by("-enrolled_date")
    )
    serializer_class = SubjectEnrollmentSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAuthenticated(), IsAdminOrTeacher()]
        return [permission() for permission in self.permission_classes]

    def get_queryset(self):
        queryset = super().get_queryset()
        subject_id = self.request.query_params.get("subject_id")
        student_id = self.request.query_params.get("student_id")
        user = self.request.user

        if user.is_authenticated and user.role == User.Role.STUDENT and not user.is_superuser:
            queryset = queryset.filter(student=user)

        if subject_id:
            queryset = queryset.filter(subject_id=subject_id)
        if student_id:
            queryset = queryset.filter(student_id=student_id)
        return queryset


class ExamScheduleViewSet(ModelViewSet):
    queryset = ExamSchedule.objects.select_related("subject", "created_by").all().order_by("exam_date", "start_time")
    serializer_class = ExamScheduleSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAuthenticated(), IsAdminOrTeacher()]
        return [permission() for permission in self.permission_classes]

    def get_queryset(self):
        queryset = self.queryset.filter(is_active=True)
        subject_id = self.request.query_params.get("subject_id")
        if subject_id:
            queryset = queryset.filter(subject_id=subject_id)
        subject_code = self.request.query_params.get("subject_code")
        if subject_code:
            queryset = queryset.filter(subject__subject_code=subject_code)

        user = self.request.user
        if user.is_authenticated and user.role == User.Role.STUDENT:
            queryset = queryset.filter(
                subject__enrollments__student=user,
                subject__enrollments__status=SubjectEnrollment.EnrollmentStatus.ACTIVE,
            )
        elif user.is_authenticated and user.role == User.Role.TEACHER and not user.is_superuser:
            queryset = queryset.filter(subject__teachers=user)

        return queryset.distinct()

    def perform_create(self, serializer):
        subject = serializer.validated_data["subject"]
        user = self.request.user
        if user.role == User.Role.TEACHER and not user.is_superuser:
            if not subject.teachers.filter(id=user.id).exists():
                raise ValidationError({"subject": "Teacher can only create schedule for assigned subjects."})
        serializer.save(created_by=user)

    def perform_update(self, serializer):
        subject = serializer.validated_data.get("subject", serializer.instance.subject)
        user = self.request.user
        if user.role == User.Role.TEACHER and not user.is_superuser:
            if not subject.teachers.filter(id=user.id).exists():
                raise ValidationError({"subject": "Teacher can only update schedule for assigned subjects."})
        serializer.save()

class GetFormatFileView(APIView):
    permission_classes = [IsAuthenticated, IsAdminOrTeacher]

    def get(self, request):
        from django.http import FileResponse
        import os

        file_path = os.path.join(os.path.dirname(__file__), "Standard_Format.xlsx")
        if not os.path.exists(file_path):
            return Response({"error": "Format file not found."}, status=status.HTTP_404_NOT_FOUND)
        return FileResponse(open(file_path, "rb"), as_attachment=True, filename="Standard_Format.xlsx")


class SubjectStudentsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            subject = Subject.objects.get(pk=pk)
        except Subject.DoesNotExist:
            return Response({"error": "Subject not found."}, status=status.HTTP_404_NOT_FOUND)

        user = request.user
        if user.role == User.Role.TEACHER and not user.is_superuser:
            if not subject.teachers.filter(pk=user.pk).exists():
                return Response({"error": "You do not have access to this subject."}, status=status.HTTP_403_FORBIDDEN)

        enrollments = SubjectEnrollment.objects.filter(subject=subject).select_related("student")
        students = [
            {
                "id": e.student.id,
                "email": e.student.email,
                "full_name": e.student.full_name,
                "enrolled_at": e.enrolled_date.isoformat() if e.enrolled_date else None,
            }
            for e in enrollments
        ]
        return Response(students, status=status.HTTP_200_OK)
