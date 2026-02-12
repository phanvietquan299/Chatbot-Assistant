from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt
from jose.exceptions import ExpiredSignatureError, JWTError

from datetime import datetime, timedelta, timezone
from typing import Dict, Any
from dotenv import load_dotenv
import os

load_dotenv()


# =====================
# CONFIG
# =====================
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")   # ĐỂ TRONG ENV KHI LÊN (ENV)
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

print("JWT_SECRET_KEY =", JWT_SECRET_KEY)


security = HTTPBearer()


# =====================
# CREATE TOKEN
# =====================
def create_token(
    payload: dict,
    expires_delta: timedelta,
    token_type: str,
) -> str:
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

def create_access_token(user_id: str) -> str:
    return create_token(
        payload={"sub": user_id},
        expires_delta=timedelta(minutes=30),
        token_type="access"
    )
# =====================


def create_refresh_token(user_id: str) -> str:
    return create_token(
        payload={"sub": user_id},
        expires_delta=timedelta(days=7),
        token_type="refresh"
    )
# =====================

def verify_token(token: str, token_type: str):
    try:
        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )

        if payload.get("typ") != token_type:
            raise HTTPException(status_code=401, detail="Invalid token type")

        return payload

    except ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")

    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    token = credentials.credentials
    payload = verify_token(token, "access")

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")

    return payload
