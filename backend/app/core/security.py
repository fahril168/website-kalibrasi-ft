from datetime import datetime, timedelta, timezone
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import Argon2Error
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from ..models import User
from .config import settings
from .database import get_db

hasher = PasswordHasher()
bearer = HTTPBearer(auto_error=False)

def verify(password: str, hashed: str) -> bool:
    try:
        return hasher.verify(hashed, password)
    except Argon2Error:
        return False

def make_token(user: User, kind: str) -> str:
    life = timedelta(minutes=15) if kind == "access" else timedelta(days=7)
    return jwt.encode({"sub": str(user.id), "type": kind, "ver": user.token_version,
                       "exp": datetime.now(timezone.utc) + life}, settings.secret_key, "HS256")

def user_from_token(token: str, kind: str, db: Session) -> User:
    try:
        data = jwt.decode(token, settings.secret_key, ["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Sesi tidak valid, silakan masuk kembali")
    try:
        user = db.get(User, int(data["sub"]))
    except (KeyError, TypeError, ValueError):
        raise HTTPException(401, "Sesi tidak valid, silakan masuk kembali")
    if not user or not user.is_active or data["type"] != kind or data["ver"] != user.token_version:
        raise HTTPException(401, "Sesi tidak valid, silakan masuk kembali")
    return user

def current_user(cred: HTTPAuthorizationCredentials | None = Depends(bearer),
                 db: Session = Depends(get_db)) -> User:
    if not cred:
        raise HTTPException(401, "Anda belum masuk")
    return user_from_token(cred.credentials, "access", db)

def optional_current_user(cred: HTTPAuthorizationCredentials | None = Depends(bearer),
                          db: Session = Depends(get_db)) -> User | None:
    if not cred:
        return None
    return user_from_token(cred.credentials, "access", db)

def require_role(*roles: str):
    def check(user: User = Depends(current_user)) -> User:
        if user.role.name not in roles:
            raise HTTPException(403, "Anda tidak memiliki akses")
        return user
    return check


def require_permission(*permissions: str):
    def check(user: User = Depends(current_user), db: Session = Depends(get_db)) -> User:
        db.refresh(user.role)
        granted = {permission.code for permission in user.role.permissions}
        if not set(permissions).intersection(granted):
            raise HTTPException(403, "Permission tidak diberikan")
        return user
    return check
