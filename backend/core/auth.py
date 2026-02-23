from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.core.jwt import verify_token

security = HTTPBearer()

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    token = credentials.credentials
    payload = verify_token(token, "access")

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    return payload

def require_roles(allowed_roles: list[str]):
    def role_checker(payload = Depends(get_current_user)):
        user_role = payload.get("role")

        if user_role not in allowed_roles:
            raise HTTPException(status_code=403, detail="Forbidden")

        return payload  
    return role_checker