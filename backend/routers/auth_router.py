from fastapi import APIRouter, HTTPException, status, Depends
from pydantic import BaseModel, EmailStr
from database import register_user, login_user
from auth import create_access_token, get_current_user_id

router = APIRouter(prefix="/auth", tags=["auth"])


class RegisterRequest(BaseModel):
    email: str
    password: str
    full_name: str


class LoginRequest(BaseModel):
    email: str
    password: str


@router.post("/register", status_code=201)
def register(body: RegisterRequest):
    if len(body.password) < 8:
        raise HTTPException(status_code=422, detail="Password must be at least 8 characters.")
    user_id, error = register_user(body.email, body.password, body.full_name)
    if error:
        raise HTTPException(status_code=409, detail=error)
    token = create_access_token(user_id)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user_id, "email": body.email, "full_name": body.full_name, "role": "coach"},
    }


@router.post("/login")
def login(body: LoginRequest):
    user = login_user(body.email, body.password)
    if not user:
        raise HTTPException(status_code=401, detail="Incorrect email or password.")
    token = create_access_token(user["id"])
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/me")
def me(user_id: int = Depends(get_current_user_id)):
    return {"user_id": user_id}
