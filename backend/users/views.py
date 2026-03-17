from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth import authenticate
from rest_framework.permissions import AllowAny, IsAuthenticated

from core.jwt import create_access_token
from users.serializers import LoginSerializer, UserDetailSerializer

class UserViewHealthCheck(APIView):
    permission_classes = [AllowAny]
    
    def get(self, request):
        return Response({"message": "User API is healthy"}, status=status.HTTP_200_OK)

class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"]
        password = serializer.validated_data["password"]

        user = authenticate(request, email=email, password=password)

        if not user:
            return Response({"error": "Invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)
        
        user_data = UserDetailSerializer(user).data
        token = create_access_token(user_id=str(user.id))

        return Response({
            "message": "Login successful",
            "user": user_data,
            "token": token
        })
