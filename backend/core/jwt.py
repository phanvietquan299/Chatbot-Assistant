from datetime import datetime, timedelta, timezone
import os
import uuid

from django.conf import settings
from django.utils import timezone as django_timezone
from jose import jwt
from jose.exceptions import ExpiredSignatureError, JWTError


# =====================
# CONFIG
# =====================

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY") or settings.SECRET_KEY
JWT_ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = 30
REFRESH_TOKEN_EXPIRE_DAYS = 7


# =====================
# CREATE TOKEN (CORE)
# =====================

def create_token(payload: dict, expires_delta: timedelta, token_type: str) -> str:
    if "sub" not in payload:
        raise ValueError("Payload must include 'sub'")

    now = datetime.now(timezone.utc)

    to_encode = payload.copy()
    to_encode.update({
        "jti": str(uuid.uuid4()),
        "iat": int(now.timestamp()),
        "exp": int((now + expires_delta).timestamp()),
        "typ": token_type
    })

    return jwt.encode(
        to_encode,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )


# =====================
# CREATE ACCESS
# =====================

def create_access_token(user_id: str) -> str:
    return create_token(
        payload={"sub": user_id},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
        token_type="access"
    )


# =====================
# CREATE REFRESH
# =====================

def create_refresh_token(user_id: str) -> str:
    return create_token(
        payload={"sub": user_id},
        expires_delta=timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS),
        token_type="refresh"
    )


# =====================
# VERIFY TOKEN (GENERIC)
# =====================

def verify_token(token: str, token_type: str):
    try:
        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )

        if payload.get("typ") != token_type:
            raise ValueError("Invalid token type")
        if is_token_blacklisted(payload):
            raise ValueError("Token has been revoked")

        return payload

    except ExpiredSignatureError:
        raise ValueError("Token expired")

    except JWTError:
        raise ValueError("Invalid token")


# =====================
# VERIFY ACCESS
# =====================

def verify_access_token(token: str):
    return verify_token(token, "access")


# =====================
# VERIFY REFRESH
# =====================

def verify_refresh_token(token: str):
    return verify_token(token, "refresh")


def _payload_to_exp_datetime(payload):
    exp = payload.get("exp")
    if not exp:
        return None
    return datetime.fromtimestamp(exp, tz=timezone.utc)


def is_token_blacklisted(payload):
    jti = payload.get("jti")
    if not jti:
        return False

    from users.models import BlacklistedToken

    return BlacklistedToken.objects.filter(jti=jti).exists()


def blacklist_token(token: str, token_type: str = None):
    try:
        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )
    except ExpiredSignatureError:
        return
    except JWTError as exc:
        raise ValueError("Invalid token") from exc

    if token_type and payload.get("typ") != token_type:
        raise ValueError("Invalid token type")

    jti = payload.get("jti")
    sub = payload.get("sub")
    expires_at = _payload_to_exp_datetime(payload)
    if not jti:
        raise ValueError("Invalid token payload")

    from users.models import BlacklistedToken, User

    user = None
    if sub:
        user = User.objects.filter(id=sub).first()

    defaults = {
        "user": user,
        "token_type": payload.get("typ", "access"),
        "expires_at": expires_at or django_timezone.now(),
    }
    BlacklistedToken.objects.get_or_create(jti=jti, defaults=defaults)
