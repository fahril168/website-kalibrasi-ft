from fastapi import Request
from sqlalchemy.orm import Session

from ..models import AccessLog, User

FACULTY_ROLES = frozenset({"mahasiswa", "dosen", "pustakawan", "admin", "pimpinan"})


def is_faculty_member(user: User | None) -> bool:
    return user is not None and user.role.name in FACULTY_ROLES


def record_access(
    db: Session,
    request: Request,
    user: User | None,
    resource_type: str,
    resource_id: int,
    action: str,
    outcome: str,
) -> None:
    db.add(
        AccessLog(
            user_id=user.id if user else None,
            resource_type=resource_type,
            resource_id=resource_id,
            action=action,
            outcome=outcome,
            ip_address=request.client.host if request.client else None,
        )
    )
    db.commit()
