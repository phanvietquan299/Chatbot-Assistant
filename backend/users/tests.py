from rest_framework.test import APITestCase
from django.urls import reverse
from rest_framework import status
from users.models import User

class UserViewTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin@gmail.com",
            password="admin12345",
            role=User.Role.ADMIN,
            full_name="Admin User",
        )

    def test_user_view_health_check(self):
        url = reverse("user-health-check")
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_login_with_valid_credentials(self):
        url = reverse("login")
        data = {
            "email": "admin@gmail.com",
            "password": "admin12345",
        }
        response = self.client.post(url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_admin_can_create_user_via_management_api(self):
        self.client.force_authenticate(user=self.admin)
        url = reverse("user-management-list")
        payload = {
            "email": "student1@example.com",
            "password": "student12345",
            "role": User.Role.STUDENT,
            "full_name": "Student One",
        }
        response = self.client.post(url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["email"], payload["email"])
