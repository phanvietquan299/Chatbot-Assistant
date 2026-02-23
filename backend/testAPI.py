from fastapi import Depends, FastAPI
from backend.core.auth import require_roles
from backend.core.jwt import create_access_token

app = FastAPI()

token = create_access_token(user_id="12345", role="admin1")
print(token)

@app.get("/test")
def test_api(dependency=Depends(require_roles(["admin"]))):
    return {"message": "This is a test API endpoint accessible only to admin users."}
    