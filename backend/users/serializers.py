from rest_framework import serializers
from .models import User


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=6)
    full_name = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True, default="")
    role = serializers.ChoiceField(
<<<<<<< Updated upstream
        choices=["STUDENT", "TEACHER"],
=======
        choices=["STUDENT", "TEACHER", "ADMIN"],
>>>>>>> Stashed changes
        required=False,
        default="STUDENT"
    )

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Email này đã được sử dụng.")
        return value


class RefreshTokenSerializer(serializers.Serializer):
    refresh_token = serializers.CharField()


class LogoutSerializer(serializers.Serializer):
    refresh_token = serializers.CharField(required=False, allow_blank=False)


class UserDetailSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="email", read_only=True)

    class Meta:
        model = User
<<<<<<< Updated upstream
        fields = ["id", "email", "username", "role", "full_name", "phone", "bio"]
=======
        fields = ["id", "email", "username", "role", "full_name", "phone", "bio", "created_at"]
>>>>>>> Stashed changes
