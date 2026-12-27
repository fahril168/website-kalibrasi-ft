import time
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session
from ..core.database import get_db
from ..core.security import current_user, hasher, make_token, user_from_token, verify
from ..models import LoginAttempt, User
from ..services.password_resets import submit_password_reset_request
from datetime import datetime, timedelta

router = APIRouter(prefix="/auth", tags=["auth"])
failures: dict[str, list[float]] = {}  # kompatibilitas test lama

class Login(BaseModel):
    identifier: str
    password: str

class Refresh(BaseModel):
    refresh_token: str

class ForgotPassword(BaseModel):
    identifier: str = Field(min_length=1, max_length=150)

class Profile(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str | None = Field(default=None, max_length=20)
    address: str | None = Field(default=None, max_length=255)
    study_program_id: int | None = None

class Password(BaseModel):
    old_password: str
    new_password: str = Field(min_length=8)

def out(u: User):
    return {"id": u.id, "name": u.name, "email": u.email,
            "student_number": u.student_number, "phone": u.phone,
            "address": u.address, "study_program": (
                {"id": u.study_program.id, "name": u.study_program.name, "code": u.study_program.code}
                if u.study_program else None
            ), "role": u.role.name}

def tokens(u: User):
    return {"access_token": make_token(u, "access"),
            "refresh_token": make_token(u, "refresh"), "user": out(u)}

@router.post("/login")
def login(body: Login, request: Request, db: Session = Depends(get_db)):
    key = f"{request.client.host}:{body.identifier.lower()}"
    cutoff = datetime.utcnow() - timedelta(seconds=300)
    recent = db.scalar(select(func.count(LoginAttempt.id)).where(
        LoginAttempt.key == key,
        LoginAttempt.attempted_at >= cutoff,
    )) or 0
    if recent >= 5:
        raise HTTPException(429, "Terlalu banyak percobaan. Coba lagi 5 menit lagi")
    user = db.scalar(select(User).where(or_(User.email == body.identifier,
                                            User.student_number == body.identifier)))
    if not user or not user.is_active or not verify(body.password, user.password_hash):
        db.add(LoginAttempt(key=key))
        db.commit()
        raise HTTPException(401, "Email/NIM atau password salah")
    db.query(LoginAttempt).filter(LoginAttempt.key == key).delete()
    db.commit()
    return tokens(user)

@router.post("/forgot-password", status_code=202)
def forgot_password(body: ForgotPassword, db: Session = Depends(get_db)):
    submit_password_reset_request(db, body.identifier)
    return {
        "message": (
            "Jika akun cocok dan aktif, permintaan reset telah diteruskan ke admin. "
            "Hubungi admin untuk konfirmasi."
        )
    }

@router.post("/refresh")
def refresh(body: Refresh, db: Session = Depends(get_db)):
    return tokens(user_from_token(body.refresh_token, "refresh", db))

@router.post("/logout", status_code=204)
def logout(user: User = Depends(current_user), db: Session = Depends(get_db)):
    user.token_version += 1
    db.commit()

@router.get("/me")
def me(user: User = Depends(current_user), db: Session = Depends(get_db)):
    if user.student_number and not user.study_program_id:
        from ..services.study_programs import resolve_by_student_number
        program = resolve_by_student_number(db, user.student_number)
        if program:
            user.study_program_id = program.id
            db.commit()
            db.refresh(user)
    return out(user)

@router.put("/profile")
def profile(body: Profile, user: User = Depends(current_user), db: Session = Depends(get_db)):
    user.name = body.name.strip()
    user.phone = (body.phone or "").strip() or None
    user.address = (body.address or "").strip() or None
    if user.student_number:
        from ..services.study_programs import resolve_by_student_number
        program = resolve_by_student_number(db, user.student_number)
        if program:
            user.study_program_id = program.id
        elif body.study_program_id is not None:
            from ..models import StudyProgram
            manual = db.get(StudyProgram, body.study_program_id)
            if not manual or not manual.is_active:
                raise HTTPException(422, "Program studi tidak valid")
            user.study_program_id = manual.id
    elif body.study_program_id is not None:
        from ..models import StudyProgram
        manual = db.get(StudyProgram, body.study_program_id)
        if not manual or not manual.is_active:
            raise HTTPException(422, "Program studi tidak valid")
        user.study_program_id = manual.id
    db.commit()
    db.refresh(user)
    return out(user)

@router.put("/password")
def password(body: Password, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if not verify(body.old_password, user.password_hash):
        raise HTTPException(400, "Password lama salah")
    user.password_hash = hasher.hash(body.new_password)
    user.token_version += 1
    db.commit()
    return tokens(user)
