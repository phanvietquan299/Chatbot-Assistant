from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import SubjectViewSet, SubjectEnrollmentViewSet

router = DefaultRouter()
router.register("enrollments", SubjectEnrollmentViewSet, basename="subject-enrollment")
router.register("", SubjectViewSet, basename="subject")

urlpatterns = [
    path("", include(router.urls)),
]
