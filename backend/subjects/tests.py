import importlib.util
from io import BytesIO

from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from subjects.models import Subject
from users.models import User


class SubjectAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin.subject@example.com",
            password="admin12345",
            role=User.Role.ADMIN,
        )
        self.teacher = User.objects.create_user(
            email="teacher.subject@example.com",
            password="teacher12345",
            role=User.Role.TEACHER,
        )
        self.student = User.objects.create_user(
            email="student.subject@example.com",
            password="student12345",
            role=User.Role.STUDENT,
        )

    def test_subject_health_check(self):
        response = self.client.get(reverse("subject-health-check"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_admin_can_create_subject(self):
        self.client.force_authenticate(user=self.admin)
        payload = {
            "subject_code": "CS101",
            "subject_name": "Introduction to CS",
            "credits": 3,
            "teachers": [self.teacher.id],
        }
        response = self.client.post(reverse("subject-management-list"), payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["subject_code"], "CS101")
        self.assertEqual(Subject.objects.count(), 1)

    def test_admin_can_create_enrollment(self):
        self.client.force_authenticate(user=self.admin)
        subject = Subject.objects.create(
            subject_code="MATH201",
            subject_name="Linear Algebra",
            credits=3,
        )
        payload = {
            "subject": subject.id,
            "student": self.student.id,
            "status": "ACTIVE",
        }
        response = self.client.post(reverse("subject-enrollment-list"), payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["student"], self.student.id)

    def test_admin_can_assign_teacher_to_subject(self):
        self.client.force_authenticate(user=self.admin)
        subject = Subject.objects.create(
            subject_code="PHY101",
            subject_name="Physics",
            credits=3,
        )

        response = self.client.post(
            reverse("subject-management-add-user", args=[subject.id]),
            {"email": self.teacher.email, "role": "teacher"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(subject.teachers.filter(id=self.teacher.id).exists())

    def test_teacher_can_add_student_to_assigned_subject(self):
        subject = Subject.objects.create(
            subject_code="CHEM101",
            subject_name="Chemistry",
            credits=3,
        )
        subject.teachers.add(self.teacher)

        self.client.force_authenticate(user=self.teacher)
        response = self.client.post(
            reverse("subject-management-add-user", args=[subject.id]),
            {"email": self.student.email, "role": "student"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(subject.enrollments.filter(student=self.student).count(), 1)

    def test_teacher_cannot_assign_teacher(self):
        subject = Subject.objects.create(
            subject_code="BIO202",
            subject_name="Biology",
            credits=3,
        )
        subject.teachers.add(self.teacher)

        self.client.force_authenticate(user=self.teacher)
        response = self.client.post(
            reverse("subject-management-add-user", args=[subject.id]),
            {"email": self.teacher.email, "role": "teacher"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_import_excel(self):
        if importlib.util.find_spec("openpyxl") is None:
            self.skipTest("openpyxl is not installed")

        from openpyxl import Workbook

        workbook = Workbook()
        teachers_sheet = workbook.active
        teachers_sheet.title = "teachers"
        teachers_sheet.append(["email", "full_name", "phone", "password"])
        teachers_sheet.append(["excel.teacher@example.com", "Excel Teacher", "0901", "teachpass123"])

        students_sheet = workbook.create_sheet("students")
        students_sheet.append(["email", "full_name", "phone", "password"])
        students_sheet.append(["excel.student@example.com", "Excel Student", "0902", "studpass123"])

        subjects_sheet = workbook.create_sheet("subjects")
        subjects_sheet.append(["subject_code", "subject_name", "credits", "teacher_emails"])
        subjects_sheet.append(["BIO101", "Biology", 3, "excel.teacher@example.com"])

        enrollments_sheet = workbook.create_sheet("enrollments")
        enrollments_sheet.append(["subject_code", "student_email", "status", "grade"])
        enrollments_sheet.append(["BIO101", "excel.student@example.com", "ACTIVE", ""])

        content = BytesIO()
        workbook.save(content)
        content.seek(0)

        self.client.force_authenticate(user=self.admin)
        upload = SimpleUploadedFile(
            "import.xlsx",
            content.read(),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        response = self.client.post(reverse("subject-management-import-excel"), {"file": upload}, format="multipart")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(User.objects.filter(email="excel.teacher@example.com", role=User.Role.TEACHER).exists())
        self.assertTrue(User.objects.filter(email="excel.student@example.com", role=User.Role.STUDENT).exists())
        self.assertTrue(Subject.objects.filter(subject_code="BIO101").exists())

    def test_teacher_can_create_exam_schedule_for_assigned_subject(self):
        subject = Subject.objects.create(
            subject_code="AI202",
            subject_name="Advanced AI",
            credits=3,
        )
        subject.teachers.add(self.teacher)

        self.client.force_authenticate(user=self.teacher)
        payload = {
            "subject": subject.id,
            "title": "Thi giữa kỳ",
            "exam_type": "MIDTERM",
            "exam_date": "2026-06-15",
            "start_time": "08:00:00",
            "end_time": "10:00:00",
            "room": "A101",
        }
        response = self.client.post(reverse("subject-exam-schedule-list"), payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["title"], "Thi giữa kỳ")
