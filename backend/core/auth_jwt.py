from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from django.contrib.auth import get_user_model

from core.jwt import verify_access_token

User = get_user_model()


class JWTAuthentication(BaseAuthentication):

    def authenticate(self, request):
        auth_header = request.headers.get("Authorization")

        if not auth_header:
            return None  # Không có token → DRF xử lý tiếp

        if not auth_header.startswith("Bearer "):
            if request.path.startswith("/chat/"):
                return None
            raise AuthenticationFailed("Invalid authentication scheme") #check format token

        token = auth_header.split()[1]

        try:
            payload = verify_access_token(token) # Verify access token
        except Exception as e:
            if request.path.startswith("/chat/"):
                return None
            raise AuthenticationFailed(str(e))

        user_id = payload.get("sub")

        if not user_id:
            raise AuthenticationFailed("Invalid token payload") # check payload

        try:
            user = User.objects.get(id=user_id) # Check user existence
        except User.DoesNotExist:
            raise AuthenticationFailed("User not found")

        return (user, None)