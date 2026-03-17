from django.urls import path
from .views import LoginView, UserViewHealthCheck

urlpatterns = [
    path("login/", LoginView.as_view(), name="login"),
    path("health/", UserViewHealthCheck.as_view(), name="user-health-check"),
]