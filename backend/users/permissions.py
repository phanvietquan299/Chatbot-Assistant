from rest_framework.permissions import BasePermission

from users.models import User


class RolePermissionMixin:
    allowed_roles = ()

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.role in self.allowed_roles or user.is_superuser)
        )


class IsAdmin(RolePermissionMixin, BasePermission):
    allowed_roles = (User.Role.ADMIN,)


class IsTeacher(RolePermissionMixin, BasePermission):
    allowed_roles = (User.Role.TEACHER,)


class IsStudent(RolePermissionMixin, BasePermission):
    allowed_roles = (User.Role.STUDENT,)


class IsAdminOrTeacher(RolePermissionMixin, BasePermission):
    allowed_roles = (User.Role.ADMIN, User.Role.TEACHER)
