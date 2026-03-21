from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from subjects.models import Subject
from users.models import User


class DocumentAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin.docs@example.com",
            password="admin12345",
            role=User.Role.ADMIN,
        )
        self.teacher = User.objects.create_user(
            email="teacher.docs@example.com",
            password="teacher12345",
            role=User.Role.TEACHER,
        )
        self.other_teacher = User.objects.create_user(
            email="other.teacher@example.com",
            password="teacher12345",
            role=User.Role.TEACHER,
        )
        self.subject = Subject.objects.create(
            subject_code="PHY101",
            subject_name="Physics",
            credits=3,
        )
        self.subject.teachers.add(self.teacher)

    def test_teacher_can_upload_document_for_own_subject(self):
        self.client.force_authenticate(user=self.teacher)
        file_obj = SimpleUploadedFile("lecture1.pdf", b"%PDF-1.4 fake content", content_type="application/pdf")
        payload = {
            "subject": self.subject.id,
            "title": "Lecture 1",
            "description": "Chapter 1",
            "file_type": "LECTURE",
            "file": file_obj,
        }
        response = self.client.post(reverse("document-list"), payload, format="multipart")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data["file"].endswith(".pdf"))

    def test_teacher_cannot_upload_document_for_subject_not_assigned(self):
        self.client.force_authenticate(user=self.other_teacher)
        file_obj = SimpleUploadedFile("notes.txt", b"plain text", content_type="text/plain")
        payload = {
            "subject": self.subject.id,
            "title": "Lecture notes",
            "file_type": "REFERENCE",
            "file": file_obj,
        }
        response = self.client.post(reverse("document-list"), payload, format="multipart")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
