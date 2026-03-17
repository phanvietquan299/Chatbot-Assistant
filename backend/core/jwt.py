from jose import jwt
from jose.exceptions import ExpiredSignatureError, JWTError

from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
from django.conf import settings
import os

load_dotenv(".env.example")  # nên dùng .env thật, không phải .env.example


# =====================
# CONFIG
# =====================

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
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
