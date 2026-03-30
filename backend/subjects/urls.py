from django.urls import include, path
from rest_framework.routers import DefaultRouter

from subjects.views import (
    ExamScheduleViewSet,
    GetFormatFileView,
    SubjectEnrollmentViewSet,
    SubjectViewHealthCheck,
    SubjectViewSet,
)

router = DefaultRouter()
router.register("manage", SubjectViewSet, basename="subject-management")
router.register("enrollments", SubjectEnrollmentViewSet, basename="subject-enrollment")
router.register("exam-schedules", ExamScheduleViewSet, basename="subject-exam-schedule")

urlpatterns = [
    path("health/", SubjectViewHealthCheck.as_view(), name="subject-health-check"),
    path("get-standard-import-template/", GetFormatFileView.as_view(), name="get-import-template"),
    path("", include(router.urls)),
]
