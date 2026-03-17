from rest_framework.test import APITestCase
from django.urls import reverse
from rest_framework import status

class UserViewTests(APITestCase):

    def test_user_view_health_check(self):
        url = reverse("user-health-check")
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
    def test_login_with_valid_credentials(self):
        url = reverse("login")
        data = {
            "email": "admin@gmail.com",
            "password": "admin123"}
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
