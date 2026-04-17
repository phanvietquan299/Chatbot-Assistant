
from rest_framework.viewsets import ModelViewSet
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth import authenticate
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.db import transaction
import os

from core.jwt import (
    blacklist_token,
    create_access_token,
    create_refresh_token,
    verify_refresh_token,
)
from users.serializers import (
    GoogleLoginSerializer,
    ImportUsersSerializer,
    LoginSerializer,
    LogoutSerializer,
    RegisterSerializer,
    RefreshTokenSerializer,
    UserDetailSerializer,
    UserManagementSerializer,
)
from users.models import User
from users.permissions import IsAdmin, IsStudent, IsTeacher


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
        if not user.is_active:
            return Response({"error": "User account is inactive"}, status=status.HTTP_401_UNAUTHORIZED)

        user_data = UserDetailSerializer(user).data
        access_token = create_access_token(user_id=str(user.id))
        refresh_token = create_refresh_token(user_id=str(user.id))

        return Response(
            {
                "message": "Login successful",
                "user": user_data,
                "token": access_token,
                "access_token": access_token,
                "refresh_token": refresh_token,
                "token_type": "Bearer",
            }
        )


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"].lower().strip()
        if User.objects.filter(email=email).exists():
            return Response({"error": "Email is already registered"}, status=status.HTTP_400_BAD_REQUEST)

        role = serializer.validated_data.get("role", User.Role.STUDENT)
        user = User.objects.create_user(
            email=email,
            password=serializer.validated_data["password"],
            full_name=serializer.validated_data.get("full_name", "").strip(),
            phone=serializer.validated_data.get("phone", "").strip(),
            bio=serializer.validated_data.get("bio", "").strip(),
            role=role,
            is_active=True,
        )

        access_token = create_access_token(user_id=str(user.id))
        refresh_token = create_refresh_token(user_id=str(user.id))

        return Response(
            {
                "message": "Register successful",
                "user": UserDetailSerializer(user).data,
                "token": access_token,
                "access_token": access_token,
                "refresh_token": refresh_token,
                "token_type": "Bearer",
            },
            status=status.HTTP_201_CREATED,
        )


class GoogleLoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = GoogleLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token = serializer.validated_data["id_token"]
        try:
            from google.oauth2 import id_token
            from google.auth.transport import requests as google_requests
        except ImportError:
            return Response(
                {"error": "google-auth package is required for Google login"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        google_client_id = os.getenv("GOOGLE_CLIENT_ID") or os.getenv("VITE_GOOGLE_CLIENT_ID")

        try:
            token_info = id_token.verify_oauth2_token(
                token,
                google_requests.Request(),
                google_client_id if google_client_id else None,
            )
        except Exception:
            return Response({"error": "Invalid Google token"}, status=status.HTTP_401_UNAUTHORIZED)

        issuer = token_info.get("iss", "")
        if issuer not in {"accounts.google.com", "https://accounts.google.com"}:
            return Response({"error": "Invalid token issuer"}, status=status.HTTP_401_UNAUTHORIZED)

        email = (token_info.get("email") or "").strip().lower()
        if not email:
            return Response({"error": "Google account does not provide email"}, status=status.HTTP_400_BAD_REQUEST)

        full_name = (token_info.get("name") or "").strip()
        default_role = os.getenv("DEFAULT_GOOGLE_ROLE", User.Role.STUDENT)
        if default_role not in {User.Role.STUDENT, User.Role.TEACHER, User.Role.ADMIN}:
            default_role = User.Role.STUDENT

        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                "full_name": full_name,
                "role": default_role,
                "is_active": True,
            },
        )

        if created and not user.full_name and full_name:
            user.full_name = full_name
            user.save(update_fields=["full_name"])

        if not user.is_active:
            return Response({"error": "User account is inactive"}, status=status.HTTP_401_UNAUTHORIZED)

        access_token = create_access_token(user_id=str(user.id))
        refresh_token = create_refresh_token(user_id=str(user.id))

        return Response(
            {
                "message": "Google login successful",
                "user": UserDetailSerializer(user).data,
                "token": access_token,
                "access_token": access_token,
                "refresh_token": refresh_token,
                "token_type": "Bearer",
            },
            status=status.HTTP_200_OK,
        )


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


class AdminImportUsersView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def post(self, request):
        serializer = ImportUsersSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        users = serializer.validated_data["users"]
        emails = [row["email"] for row in users]
        existing_emails = set(User.objects.filter(email__in=emails).values_list("email", flat=True))
        if existing_emails:
            return Response(
                {"error": "Some emails already exist.", "duplicates": sorted(existing_emails)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        default_password = os.getenv("DEFAULT_IMPORTED_USER_PASSWORD", "ChangeMe123!").strip() or "ChangeMe123!"

        created_users = []
        with transaction.atomic():
            for row in users:
                user = User.objects.create_user(
                    email=row["email"],
                    password=default_password,
                    full_name=row["name"],
                    role=row["role"].upper(),
                    is_active=True,
                )
                created_users.append(UserManagementSerializer(user).data)

        return Response(
            {
                "message": f"Imported {len(created_users)} users successfully.",
                "imported": len(created_users),
                "users": created_users,
            },
            status=status.HTTP_201_CREATED,
        )


class AdminImportUsersExcelView(APIView):
    """Import users from an Excel (.xlsx) or CSV (.csv) file."""
    permission_classes = [IsAuthenticated, IsAdmin]

    def post(self, request):
        import csv
        import io

        file = request.FILES.get("file")
        if not file:
            return Response({"error": "No file provided."}, status=status.HTTP_400_BAD_REQUEST)

        file_name = file.name.lower()
        if not (file_name.endswith(".xlsx") or file_name.endswith(".csv")):
            return Response({"error": "Only .xlsx and .csv files are supported."}, status=status.HTTP_400_BAD_REQUEST)

        rows = []
        if file_name.endswith(".xlsx"):
            try:
                from openpyxl import load_workbook
            except ImportError:
                return Response(
                    {"error": "openpyxl is required to import Excel files."},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

            try:
                workbook = load_workbook(file, data_only=True)
            except Exception:
                return Response({"error": "Invalid Excel file format."}, status=status.HTTP_400_BAD_REQUEST)

            sheet_name = "users" if "users" in workbook.sheetnames else workbook.sheetnames[0]
            sheet = workbook[sheet_name]
            values = list(sheet.iter_rows(values_only=True))
            if len(values) < 2:
                return Response({"error": "The users sheet has no data rows."}, status=status.HTTP_400_BAD_REQUEST)

            headers = [str(item).strip().lower() if item else "" for item in values[0]]
            for line_no, row_values in enumerate(values[1:], start=2):
                if not row_values or all(v is None or str(v).strip() == "" for v in row_values):
                    continue
                row_data = {}
                for index, header in enumerate(headers):
                    if not header:
                        continue
                    row_data[header] = row_values[index] if index < len(row_values) else ""
                row_data["_line"] = line_no
                rows.append(row_data)
        else:
            try:
                text = file.read().decode("utf-8-sig")
            except Exception:
                return Response({"error": "Unable to decode CSV file as UTF-8."}, status=status.HTTP_400_BAD_REQUEST)

            reader = csv.DictReader(io.StringIO(text))
            if not reader.fieldnames:
                return Response({"error": "CSV header is missing."}, status=status.HTTP_400_BAD_REQUEST)

            for line_no, row in enumerate(reader, start=2):
                normalized = {str(k).strip().lower(): (v or "") for k, v in row.items()}
                normalized["_line"] = line_no
                rows.append(normalized)

        if not rows:
            return Response({"error": "No valid rows found in the import file."}, status=status.HTTP_400_BAD_REQUEST)

        default_password = os.getenv("DEFAULT_IMPORTED_USER_PASSWORD", "ChangeMe123!").strip() or "ChangeMe123!"
        valid_roles = {"student": User.Role.STUDENT, "teacher": User.Role.TEACHER}
        created_users = []
        skipped = []
        errors = []

        with transaction.atomic():
            for row in rows:
                line_no = row.get("_line", "?")
                email = str(row.get("email", "")).strip().lower()
                name = str(row.get("name") or row.get("full_name") or row.get("username") or "").strip()
                role_str = str(row.get("role", "student")).strip().lower()

                if not email:
                    errors.append(f"Row {line_no}: email is required.")
                    continue

                if role_str not in valid_roles:
                    errors.append(f"Row {line_no}: role must be student or teacher.")
                    continue

                if not name:
                    name = email.split("@")[0]

                role = valid_roles.get(role_str, User.Role.STUDENT)

                if User.objects.filter(email=email).exists():
                    skipped.append(email)
                    continue

                user = User.objects.create_user(
                    email=email,
                    password=default_password,
                    full_name=name,
                    role=role,
                    is_active=True,
                )
                created_users.append(UserManagementSerializer(user).data)

        message = f"Imported {len(created_users)} users successfully."
        if skipped:
            message += f" {len(skipped)} skipped (already exist)."
        if errors:
            message += f" {len(errors)} rows had errors."

        return Response(
            {
                "message": message,
                "imported": len(created_users),
                "skipped": skipped,
                "errors": errors[:20],
                "users": created_users,
            },
            status=status.HTTP_201_CREATED,
        )
