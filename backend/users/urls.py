from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminImportUsersView,
    AdminImportUsersExcelView,
    AdminRoleView,
    GoogleLoginView,
    LoginView,
    LogoutView,
    MeView,
    RegisterView,
    RefreshTokenView,
    StudentRoleView,
    TeacherRoleView,
    UserViewHealthCheck,
    UserViewSet,
)

router = DefaultRouter()
router.register("manage", UserViewSet, basename="user-management")

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("google/", GoogleLoginView.as_view(), name="google-login"),
    path("refresh/", RefreshTokenView.as_view(), name="refresh-token"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("me/", MeView.as_view(), name="me"),
    path("roles/admin/", AdminRoleView.as_view(), name="role-admin"),
    path("roles/teacher/", TeacherRoleView.as_view(), name="role-teacher"),
    path("roles/student/", StudentRoleView.as_view(), name="role-student"),
    path("health/", UserViewHealthCheck.as_view(), name="user-health-check"),
    path("import-users/", AdminImportUsersView.as_view(), name="user-import"),
    path("import-users-excel/", AdminImportUsersExcelView.as_view(), name="user-import-excel"),
    path("", include(router.urls)),
]
