
from rest_framework.viewsets import ModelViewSet
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth import authenticate
from rest_framework.permissions import AllowAny, IsAuthenticated

from core.jwt import (
    blacklist_token,
    create_access_token,
    create_refresh_token,
    verify_refresh_token,
)
from users.serializers import (
    LoginSerializer,
    LogoutSerializer,
    RefreshTokenSerializer,
    RegisterSerializer,
    UserDetailSerializer,
    UserManagementSerializer,
)
from users.models import User
from users.permissions import IsAdmin, IsStudent, IsTeacher

class UserViewHealthCheck(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"message": "User API is healthy"}, status=status.HTTP_200_OK)


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            first_error = next(iter(serializer.errors.values()))
            if isinstance(first_error, list) and len(first_error) > 0:
                return Response({"error": first_error[0]}, status=status.HTTP_400_BAD_REQUEST)
            return Response({"error": str(serializer.errors)}, status=status.HTTP_400_BAD_REQUEST)

        email = serializer.validated_data["email"]
        password = serializer.validated_data["password"]
        full_name = serializer.validated_data.get("full_name", "")
        phone = serializer.validated_data.get("phone", "")
        role = serializer.validated_data.get("role", "STUDENT")

        user = User.objects.create_user(
            email=email,
            password=password,
            full_name=full_name,
            phone=phone,
            role=role,
        )

        access_token = create_access_token(user_id=str(user.id))
        refresh_token = create_refresh_token(user_id=str(user.id))

        return Response({
            "message": "Đăng ký thành công!",
            "user": UserDetailSerializer(user).data,
            "token": access_token,
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "Bearer",
        }, status=status.HTTP_201_CREATED)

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
        if not user.is_active:
            return Response({"error": "User account is inactive"}, status=status.HTTP_401_UNAUTHORIZED)
        
        user_data = UserDetailSerializer(user).data
        access_token = create_access_token(user_id=str(user.id))
        refresh_token = create_refresh_token(user_id=str(user.id))

        return Response({
            "message": "Login successful",
            "user": user_data,
            "token": access_token,
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "Bearer",
        })


class RefreshTokenView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RefreshTokenSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        old_refresh_token = serializer.validated_data["refresh_token"]
        payload = verify_refresh_token(old_refresh_token)
        user_id = payload.get("sub")
        if not user_id:
            return Response({"error": "Invalid token payload"}, status=status.HTTP_401_UNAUTHORIZED)

        user = User.objects.filter(id=user_id, is_active=True).first()
        if not user:
            return Response({"error": "User not found or inactive"}, status=status.HTTP_401_UNAUTHORIZED)

        blacklist_token(old_refresh_token, token_type="refresh")
        access_token = create_access_token(user_id=str(user.id))
        refresh_token = create_refresh_token(user_id=str(user.id))

        return Response(
            {
                "access_token": access_token,
                "refresh_token": refresh_token,
                "token_type": "Bearer",
            },
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            access_token = auth_header.split(" ", 1)[1].strip()
            blacklist_token(access_token, token_type="access")

        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        refresh_token = serializer.validated_data.get("refresh_token")
        if refresh_token:
            blacklist_token(refresh_token, token_type="refresh")

        return Response({"message": "Logout successful"}, status=status.HTTP_200_OK)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserDetailSerializer(request.user).data, status=status.HTTP_200_OK)
    
    def patch(self, request):
        serializer = UserDetailSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save() # Update toàn bộ thông tin, nếu thiếu trường nào sẽ báo lỗi
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    def put(self, request):
        serializer = UserDetailSerializer(request.user, data=request.data)
        if serializer.is_valid():
            serializer.save() # Update toàn bộ thông tin, nếu thiếu trường nào sẽ báo lỗi
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AdminRoleView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        return Response({"role": "ADMIN", "message": "Access granted"}, status=status.HTTP_200_OK)


class TeacherRoleView(APIView):
    permission_classes = [IsAuthenticated, IsTeacher]

    def get(self, request):
        return Response({"role": "TEACHER", "message": "Access granted"}, status=status.HTTP_200_OK)


class StudentRoleView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        return Response({"role": "STUDENT", "message": "Access granted"}, status=status.HTTP_200_OK)


class UserViewSet(ModelViewSet):
    queryset = User.objects.all().order_by("created_at")
    serializer_class = UserManagementSerializer
    permission_classes = [IsAuthenticated, IsAdmin]


class GoogleLoginView(APIView):
    """Exchange a Google ID token for a session JWT pair."""
    permission_classes = [AllowAny]

    def post(self, request):
        id_token = request.data.get("id_token")
        if not id_token:
            return Response(
                {"error": "id_token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            import requests
            # Verify the token with Google
            resp = requests.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": id_token},
                timeout=10,
            )
            if resp.status_code != 200:
                return Response(
                    {"error": "Invalid Google token."},
                    status=status.HTTP_401_UNAUTHORIZED,
                )
            payload = resp.json()
            google_email = payload.get("email")
            if not google_email:
                return Response(
                    {"error": "Google token does not contain an email."},
                    status=status.HTTP_401_UNAUTHORIZED,
                )

            # Find or create the user
            user = User.objects.filter(email=google_email).first()
            if not user:
                # Determine role from the request or default to STUDENT
                role = request.data.get("role", User.Role.STUDENT)
                user = User.objects.create_user(
                    email=google_email,
                    password=None,
                    full_name=payload.get("name", ""),
                    role=role,
                )
                # Google users have no password — they can only log in via Google
            elif not user.is_active:
                return Response(
                    {"error": "Tài khoản đã bị vô hiệu hóa."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            access_token = create_access_token(user_id=str(user.id))
            refresh_token = create_refresh_token(user_id=str(user.id))

            return Response(
                {
                    "message": "Đăng nhập Google thành công!",
                    "user": UserDetailSerializer(user).data,
                    "access_token": access_token,
                    "refresh_token": refresh_token,
                    "token_type": "Bearer",
                },
                status=status.HTTP_200_OK,
            )

        except Exception as e:
            return Response(
                {"error": f"Lỗi xác thực Google: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
