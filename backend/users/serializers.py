from rest_framework import serializers
import os

from .models import User


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    full_name = serializers.CharField(required=False, allow_blank=True)
    phone = serializers.CharField(required=False, allow_blank=True)
    bio = serializers.CharField(required=False, allow_blank=True)
    role = serializers.ChoiceField(
        choices=[User.Role.STUDENT, User.Role.TEACHER],
        required=False,
        default=User.Role.STUDENT,
    )


class GoogleLoginSerializer(serializers.Serializer):
    id_token = serializers.CharField(write_only=True)


class RefreshTokenSerializer(serializers.Serializer):
    refresh_token = serializers.CharField()


class LogoutSerializer(serializers.Serializer):
    refresh_token = serializers.CharField(required=False, allow_blank=False)


class UserDetailSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="email", read_only=True)

    class Meta:
        model = User
        fields = ["id", "email", "username", "role", "full_name", "phone", "bio"]


class UserManagementSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, min_length=8)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "password",
            "role",
            "full_name",
            "phone",
            "bio",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        default_password = os.getenv("DEFAULT_ADMIN_USER_PASSWORD", "ChangeMe123!").strip() or "ChangeMe123!"
        return User.objects.create_user(password=password or default_password, **validated_data)

    def validate(self, attrs):
        return attrs

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class ImportUserRowSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=255)
    email = serializers.EmailField()
    role = serializers.CharField(max_length=20)

    def validate_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Name is required.")
        return cleaned

    def validate_email(self, value):
        return value.strip().lower()

    def validate_role(self, value):
        normalized = value.strip().lower()
        if normalized not in {"student", "teacher"}:
            raise serializers.ValidationError("Role must be student or teacher.")
        return normalized


class ImportUsersSerializer(serializers.Serializer):
    users = ImportUserRowSerializer(many=True, allow_empty=False)

    def validate_users(self, value):
        seen_emails = set()
        duplicates = []
        for index, row in enumerate(value, start=1):
            email = row["email"]
            if email in seen_emails:
                duplicates.append({"row": index, "email": email})
            seen_emails.add(email)

        if duplicates:
            raise serializers.ValidationError({"duplicate_emails": duplicates})

        return value
