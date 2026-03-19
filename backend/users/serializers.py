from rest_framework import serializers
from .models import User


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class RefreshTokenSerializer(serializers.Serializer):
    refresh_token = serializers.CharField()


class LogoutSerializer(serializers.Serializer):
    refresh_token = serializers.CharField(required=False, allow_blank=False)


class UserDetailSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="email", read_only=True)

    class Meta:
        model = User
        fields = ["id", "email", "username", "role", "full_name", "phone", "bio"]
