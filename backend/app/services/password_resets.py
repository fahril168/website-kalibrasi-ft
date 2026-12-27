from fastapi import HTTPException, Request
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from ..core.audit import audit
from ..core.security import hasher
from ..models import PasswordResetRequest, User

DEFAULT_RESET_PASSWORD = "password"


def submit_password_reset_request(db: Session, identifier: str) -> None:
    value = identifier.strip()
    if not value:
        return

    user = db.scalar(
        select(User)
        .where(
            User.is_active.is_(True),
            or_(
                func.lower(User.email) == value.lower(),
                User.student_number == value,
            ),
        )
        .with_for_update()
    )
    if not user:
        return

    existing = db.scalar(
        select(PasswordResetRequest.id)
        .where(
            PasswordResetRequest.user_id == user.id,
            PasswordResetRequest.status == "pending",
        )
        .limit(1)
    )
    if existing:
        return

    db.add(PasswordResetRequest(user_id=user.id))
    db.commit()


def list_password_reset_requests(
    db: Session,
    *,
    status_filter: str,
    page: int,
    limit: int,
) -> tuple[list[PasswordResetRequest], int]:
    stmt = select(PasswordResetRequest).where(
        PasswordResetRequest.status == status_filter
    )
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    items = db.scalars(
        stmt.options(
            selectinload(PasswordResetRequest.user).selectinload(User.role)
        )
        .order_by(PasswordResetRequest.requested_at.desc(), PasswordResetRequest.id.desc())
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    return items, total


def approve_password_reset_request(
    db: Session,
    request_id: int,
    actor: User,
    request: Request,
) -> None:
    reset_request = db.scalar(
        select(PasswordResetRequest)
        .options(selectinload(PasswordResetRequest.user))
        .where(PasswordResetRequest.id == request_id)
        .with_for_update()
    )
    if not reset_request:
        raise HTTPException(404, "Permintaan reset tidak ditemukan")
    if reset_request.status != "pending":
        raise HTTPException(409, "Permintaan reset sudah diproses")
    if not reset_request.user.is_active:
        raise HTTPException(409, "Akun pengguna tidak aktif")

    reset_request.user.password_hash = hasher.hash(DEFAULT_RESET_PASSWORD)
    reset_request.user.token_version += 1
    reset_request.status = "approved"
    reset_request.reviewed_by_user_id = actor.id
    reset_request.reviewed_at = func.now()
    audit(
        db,
        actor,
        "APPROVE_PASSWORD_RESET",
        "password_reset_requests",
        reset_request.id,
        {"user_id": reset_request.user_id},
        request,
    )
    db.commit()


def reject_password_reset_request(
    db: Session,
    request_id: int,
    actor: User,
    request: Request,
) -> None:
    reset_request = db.scalar(
        select(PasswordResetRequest)
        .where(PasswordResetRequest.id == request_id)
        .with_for_update()
    )
    if not reset_request:
        raise HTTPException(404, "Permintaan reset tidak ditemukan")
    if reset_request.status != "pending":
        raise HTTPException(409, "Permintaan reset sudah diproses")

    reset_request.status = "rejected"
    reset_request.reviewed_by_user_id = actor.id
    reset_request.reviewed_at = func.now()
    audit(
        db,
        actor,
        "REJECT_PASSWORD_RESET",
        "password_reset_requests",
        reset_request.id,
        {"user_id": reset_request.user_id},
        request,
    )
    db.commit()
