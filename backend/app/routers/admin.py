from datetime import datetime, timezone
import time

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..core.audit import audit
from ..core.database import get_db
from ..core.security import hasher, require_permission, require_role
from ..models import (
    AcademicPeriod,
    AuditLog,
    Author,
    Book,
    Category,
    DdcClassification,
    DigitalCollection,
    DocumentType,
    Permission,
    RackLocation,
    Repository,
    Role,
    Setting,
    StudyProgram,
    User,
)
from ..services.password_resets import (
    approve_password_reset_request,
    list_password_reset_requests,
    reject_password_reset_request,
)

router = APIRouter(prefix="/admin", tags=["admin"])
started_at = time.monotonic()


class UserCreate(BaseModel):
    name: str
    email: str
    password: str
    role_id: int
    student_number: str | None = None
    study_program_id: int | None = None


class UserUpdate(BaseModel):
    name: str | None = None
    email: str | None = None
    role_id: int | None = None
    student_number: str | None = None
    is_active: bool | None = None
    study_program_id: int | None = None


class ResetPassword(BaseModel):
    password: str = Field(min_length=8)


class RolePermissions(BaseModel):
    permission_ids: list[int]


class StudyProgramUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    code: str | None = Field(default=None, max_length=30)
    degree: str | None = Field(default=None, max_length=30)
    faculty: str | None = Field(default=None, max_length=150)
    head_name: str | None = Field(default=None, max_length=150)
    is_active: bool = True


class StudyProgramPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    code: str | None = Field(default=None, max_length=30)
    degree: str | None = Field(default=None, max_length=30)
    faculty: str | None = Field(default=None, max_length=150)
    head_name: str | None = Field(default=None, max_length=150)
    is_active: bool | None = None


class SettingUpdate(BaseModel):
    value: str


class DdcCreate(BaseModel):
    code: str
    name: str
    description: str | None = None
    is_active: bool = True


class DocumentTypeCreate(BaseModel):
    code: str
    name: str
    allowed_formats: str | None = None


class AcademicPeriodCreate(BaseModel):
    code: str
    name: str
    start_date: str | None = None
    end_date: str | None = None
    is_active: bool = True


class RackLocationCreate(BaseModel):
    code: str
    name: str
    description: str | None = None


class RoleCreate(BaseModel):
    name: str = Field(min_length=1, max_length=30)


def user_out(user: User):
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "student_number": user.student_number,
        "role": user.role.name,
        "role_id": user.role_id,
        "study_program_id": user.study_program_id,
        "study_program": user.study_program.name if user.study_program else None,
        "is_active": user.is_active,
        "created_at": user.created_at,
    }


@router.get("/users")
def users(
    q: str | None = None,
    role_id: int | None = None,
    status: str | None = None,
    page: int = 1,
    limit: int = 20,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("users.manage")),
):
    if page < 1:
        raise HTTPException(422, "Halaman harus minimal 1")
    if limit < 1 or limit > 100:
        raise HTTPException(422, "Limit harus antara 1 dan 100")

    query = select(User)
    if role_id:
        query = query.where(User.role_id == role_id)
    if status:
        normalized = status.lower()
        if normalized not in ("aktif", "nonaktif", "active", "inactive"):
            raise HTTPException(422, "Status filter tidak valid")
        query = query.where(User.is_active.is_(normalized in ("aktif", "active")))
    if q:
        term = f"%{q.strip()}%"
        query = query.where(
            or_(
                User.name.ilike(term),
                User.email.ilike(term),
                User.student_number.ilike(term),
            )
        )

    count_query = select(func.count()).select_from(query.subquery())
    total = db.scalar(count_query) or 0
    items = db.scalars(
        query.order_by(User.id.desc()).offset((page - 1) * limit).limit(limit)
    ).all()
    pages = (total + limit - 1) // limit
    return {
        "items": [user_out(item) for item in items],
        "total": total,
        "page": page,
        "limit": limit,
        "pages": pages,
    }


@router.get("/users/{user_id}")
def get_user(user_id: int, db: Session = Depends(get_db), user: User = Depends(require_permission("users.manage"))):
    item = db.get(User, user_id)
    if not item:
        raise HTTPException(404, "Pengguna tidak ditemukan")
    return user_out(item)

@router.post("/users")
def create_user(body: UserCreate, db: Session = Depends(get_db), user: User = Depends(require_permission("users.manage"))):
    from ..services.study_programs import resolve_by_student_number
    student_number = body.student_number.strip() if body.student_number else None
    if student_number == "":
        student_number = None
    study_program_id = body.study_program_id
    resolved = resolve_by_student_number(db, student_number)
    if resolved:
        study_program_id = resolved.id
    item = User(name=body.name, email=body.email, password_hash=hasher.hash(body.password),
                role_id=body.role_id, student_number=student_number,
                study_program_id=study_program_id)
    db.add(item)
    db.commit()
    db.refresh(item)
    audit(db, user, "CREATE_USER", "users", item.id, {"email": item.email})
    db.commit()
    return user_out(item)


@router.patch("/users/{user_id}")
def update_user(user_id: int, body: UserUpdate, db: Session = Depends(get_db), actor: User = Depends(require_permission("users.manage"))):
    item = db.get(User, user_id)
    if not item:
        raise HTTPException(404, "Pengguna tidak ditemukan")
    if body.is_active is False and item.role.name == "admin" and item.is_active:
        active_admins = db.scalar(select(func.count(User.id)).where(User.role_id == item.role_id, User.is_active.is_(True)))
        if active_admins <= 1:
            raise HTTPException(409, "Admin terakhir tidak dapat dinonaktifkan")
    data = body.model_dump(exclude_unset=True)
    if "student_number" in data and isinstance(data["student_number"], str):
        data["student_number"] = data["student_number"].strip() or None
    for key, value in data.items():
        setattr(item, key, value)
    from ..services.study_programs import resolve_by_student_number
    resolved = resolve_by_student_number(db, item.student_number)
    if resolved:
        item.study_program_id = resolved.id
    db.commit()
    audit(db, actor, "UPDATE_USER", "users", item.id, data)
    db.commit()
    db.refresh(item)
    return user_out(item)


@router.post("/users/{user_id}/reset-password")
def reset_password(user_id: int, body: ResetPassword, db: Session = Depends(get_db), actor: User = Depends(require_permission("users.manage"))):
    item = db.get(User, user_id)
    if not item:
        raise HTTPException(404, "Pengguna tidak ditemukan")
    item.password_hash = hasher.hash(body.password)
    item.token_version += 1
    db.commit()
    audit(db, actor, "RESET_USER_PASSWORD", "users", item.id)
    db.commit()
    return {"ok": True}


@router.get("/password-reset-requests")
def password_reset_requests(
    status_filter: str = Query(default="pending", alias="status"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    actor: User = Depends(require_role("admin")),
):
    if status_filter not in {"pending", "approved", "rejected"}:
        raise HTTPException(422, "Status permintaan reset tidak valid")

    items, total = list_password_reset_requests(
        db, status_filter=status_filter, page=page, limit=limit
    )
    return {
        "items": [
            {
                "id": item.id,
                "user_id": item.user_id,
                "name": item.user.name,
                "email": item.user.email,
                "student_number": item.user.student_number,
                "role": item.user.role.name,
                "status": item.status,
                "requested_at": item.requested_at,
            }
            for item in items
        ],
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit,
    }


@router.post("/password-reset-requests/{request_id}/approve")
def approve_password_reset(
    request_id: int,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_role("admin")),
):
    approve_password_reset_request(db, request_id, actor, request)
    return {"ok": True, "message": "Password pengguna berhasil diatur ke password default."}


@router.post("/password-reset-requests/{request_id}/reject")
def reject_password_reset(
    request_id: int,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_role("admin")),
):
    reject_password_reset_request(db, request_id, actor, request)
    return {"ok": True}


@router.get("/roles")
def roles(db: Session = Depends(get_db), user: User = Depends(require_permission("roles.manage"))):
    role_items = db.scalars(select(Role).order_by(Role.id)).all()
    return {"items": [
                {
                    "id": r.id,
                    "name": r.name,
                    "permission_ids": [p.id for p in r.permissions],
                    "user_count": db.scalar(select(func.count(User.id)).where(User.role_id == r.id)) or 0,
                }
                for r in role_items
            ],
            "permissions": [{"id": p.id, "code": p.code} for p in db.scalars(select(Permission).order_by(Permission.code)).all()]}


@router.post("/roles")
def create_role(body: RoleCreate, db: Session = Depends(get_db), actor: User = Depends(require_permission("roles.manage"))):
    existing = db.scalar(select(Role).where(Role.name == body.name.strip()))
    if existing:
        raise HTTPException(409, "Peran dengan nama tersebut sudah ada")
    role = Role(name=body.name.strip())
    db.add(role)
    db.commit()
    db.refresh(role)
    audit(db, actor, "CREATE_ROLE", "roles", role.id, {"name": role.name})
    db.commit()
    return {"id": role.id, "name": role.name, "permission_ids": [], "user_count": 0}


@router.put("/roles/{role_id}/permissions")
def set_role_permissions(role_id: int, body: RolePermissions, db: Session = Depends(get_db), actor: User = Depends(require_permission("roles.manage"))):
    role = db.get(Role, role_id)
    if not role:
        raise HTTPException(404, "Role tidak ditemukan")
    permissions = db.scalars(select(Permission).where(Permission.id.in_(body.permission_ids))).all()
    role.permissions = permissions
    db.commit()
    audit(db, actor, "UPDATE_ROLE_PERMISSIONS", "roles", role.id, {"permission_ids": body.permission_ids})
    db.commit()
    return {"id": role.id, "permission_ids": [p.id for p in role.permissions]}


@router.get("/study-programs")
def study_programs(db: Session = Depends(get_db), user: User = Depends(require_permission("study_programs.manage"))):
    return {"items": [
        {
            "id": p.id,
            "name": p.name,
            "code": p.code,
            "degree": p.degree,
            "faculty": p.faculty,
            "head_name": p.head_name,
            "is_active": p.is_active,
        }
        for p in db.scalars(select(StudyProgram).order_by(StudyProgram.name)).all()
    ]}


@router.post("/study-programs")
def create_study_program(body: StudyProgramUpdate, db: Session = Depends(get_db), actor: User = Depends(require_permission("study_programs.manage"))):
    name = body.name.strip()
    code = body.code.strip() if body.code else None
    degree = body.degree.strip() if body.degree else None
    if code:
        existing_code = db.scalar(select(StudyProgram).where(StudyProgram.code == code))
        if existing_code:
            raise HTTPException(409, "Kode program studi sudah digunakan")
    existing_name = db.scalar(select(StudyProgram).where(StudyProgram.name == name, StudyProgram.degree == degree))
    if existing_name:
        raise HTTPException(409, "Program studi dengan nama dan jenjang yang sama sudah ada")
    item = StudyProgram(
        name=name,
        code=code,
        degree=degree,
        faculty=body.faculty.strip() if body.faculty else None,
        head_name=body.head_name.strip() if body.head_name else None,
        is_active=body.is_active,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "name": item.name, "code": item.code, "degree": item.degree,
            "faculty": item.faculty, "head_name": item.head_name, "is_active": item.is_active}


@router.patch("/study-programs/{item_id}")
def update_study_program(item_id: int, body: StudyProgramPatch, db: Session = Depends(get_db), actor: User = Depends(require_permission("study_programs.manage"))):
    item = db.get(StudyProgram, item_id)
    if not item:
        raise HTTPException(404, "Program studi tidak ditemukan")
    data = body.model_dump(exclude_unset=True)
    if "code" in data and data["code"]:
        existing_code = db.scalar(select(StudyProgram).where(StudyProgram.code == data["code"].strip(), StudyProgram.id != item_id))
        if existing_code:
            raise HTTPException(409, "Kode program studi sudah digunakan")
    next_name = data["name"].strip() if "name" in data and data["name"] else item.name
    next_degree = data["degree"].strip() if "degree" in data and data["degree"] else (None if "degree" in data else item.degree)
    if "degree" in data and isinstance(data["degree"], str) and not data["degree"].strip():
        next_degree = None
    existing_name = db.scalar(
        select(StudyProgram).where(
            StudyProgram.name == next_name,
            StudyProgram.degree == next_degree,
            StudyProgram.id != item_id,
        )
    )
    if existing_name:
        raise HTTPException(409, "Program studi dengan nama dan jenjang yang sama sudah ada")
    for key, value in data.items():
        if isinstance(value, str):
            value = value.strip() or None
        setattr(item, key, value)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "name": item.name, "code": item.code, "degree": item.degree,
            "faculty": item.faculty, "head_name": item.head_name, "is_active": item.is_active}


@router.delete("/study-programs/{item_id}")
def delete_study_program(
    item_id: int,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("study_programs.manage")),
):
    item = db.get(StudyProgram, item_id)
    if not item:
        raise HTTPException(404, "Program studi tidak ditemukan")
    reference_counts = {
        "users": db.scalar(select(func.count(User.id)).where(User.study_program_id == item_id)) or 0,
        "books": db.scalar(select(func.count(Book.id)).where(Book.study_program_id == item_id)) or 0,
        "digital_collections": db.scalar(select(func.count(DigitalCollection.id)).where(DigitalCollection.study_program_id == item_id)) or 0,
        "repositories": db.scalar(select(func.count(Repository.id)).where(Repository.study_program_id == item_id)) or 0,
    }
    used_by = [name for name, count in reference_counts.items() if count]
    if used_by:
        raise HTTPException(
            409,
            "Program studi tidak dapat dihapus karena masih digunakan oleh: " + ", ".join(used_by),
        )
    audit(db, actor, "DELETE_STUDY_PROGRAM", "study_programs", item.id, {"name": item.name, "code": item.code}, request)
    db.delete(item)
    db.commit()
    return {"ok": True, "deleted_id": item_id}


@router.get("/master-data")
def master_data(db: Session = Depends(get_db), user: User = Depends(require_permission("master_data.manage"))):
    return {
        "ddc": [
            {"id": i.id, "code": i.code, "name": i.name, "description": i.description, "is_active": i.is_active}
            for i in db.scalars(select(DdcClassification).order_by(DdcClassification.code)).all()
        ],
        "document_types": [
            {"id": i.id, "code": i.code, "name": i.name, "allowed_formats": i.allowed_formats}
            for i in db.scalars(select(DocumentType).order_by(DocumentType.code)).all()
        ],
        "academic_periods": [
            {"id": i.id, "code": i.code, "name": i.name,
             "start_date": i.start_date.isoformat() if i.start_date else None,
             "end_date": i.end_date.isoformat() if i.end_date else None,
             "is_active": i.is_active}
            for i in db.scalars(select(AcademicPeriod).order_by(AcademicPeriod.code)).all()
        ],
        "rack_locations": [
            {"id": i.id, "code": i.code, "name": i.name, "description": i.description}
            for i in db.scalars(select(RackLocation).order_by(RackLocation.code)).all()
        ],
    }


@router.post("/master-data/ddc")
def create_ddc(body: DdcCreate, db: Session = Depends(get_db), actor: User = Depends(require_permission("master_data.manage"))):
    item = DdcClassification(code=body.code.strip(), name=body.name.strip(), description=body.description, is_active=body.is_active)
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "code": item.code, "name": item.name, "description": item.description, "is_active": item.is_active}


@router.patch("/master-data/ddc/{item_id}")
def update_ddc(item_id: int, body: DdcCreate, db: Session = Depends(get_db), actor: User = Depends(require_permission("master_data.manage"))):
    item = db.get(DdcClassification, item_id)
    if not item:
        raise HTTPException(404, "Data DDC tidak ditemukan")
    item.code, item.name, item.description, item.is_active = body.code.strip(), body.name.strip(), body.description, body.is_active
    db.commit()
    return {"id": item.id, "code": item.code, "name": item.name, "description": item.description, "is_active": item.is_active}


@router.delete("/master-data/ddc/{item_id}")
def delete_ddc(item_id: int, db: Session = Depends(get_db), actor: User = Depends(require_permission("master_data.manage"))):
    item = db.get(DdcClassification, item_id)
    if not item:
        raise HTTPException(404, "Data DDC tidak ditemukan")
    db.delete(item)
    db.commit()
    return {"ok": True}


@router.post("/master-data/document-types")
def create_document_type(body: DocumentTypeCreate, db: Session = Depends(get_db), actor: User = Depends(require_permission("master_data.manage"))):
    item = DocumentType(code=body.code.strip(), name=body.name.strip(), allowed_formats=body.allowed_formats)
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "code": item.code, "name": item.name, "allowed_formats": item.allowed_formats}


@router.patch("/master-data/document-types/{item_id}")
def update_document_type(item_id: int, body: DocumentTypeCreate, db: Session = Depends(get_db), actor: User = Depends(require_permission("master_data.manage"))):
    item = db.get(DocumentType, item_id)
    if not item:
        raise HTTPException(404, "Jenis dokumen tidak ditemukan")
    item.code, item.name, item.allowed_formats = body.code.strip(), body.name.strip(), body.allowed_formats
    db.commit()
    return {"id": item.id, "code": item.code, "name": item.name, "allowed_formats": item.allowed_formats}


@router.delete("/master-data/document-types/{item_id}")
def delete_document_type(item_id: int, db: Session = Depends(get_db), actor: User = Depends(require_permission("master_data.manage"))):
    item = db.get(DocumentType, item_id)
    if not item:
        raise HTTPException(404, "Jenis dokumen tidak ditemukan")
    db.delete(item)
    db.commit()
    return {"ok": True}


@router.post("/master-data/academic-periods")
def create_academic_period(body: AcademicPeriodCreate, db: Session = Depends(get_db), actor: User = Depends(require_permission("master_data.manage"))):
    from datetime import date
    item = AcademicPeriod(
        code=body.code.strip(),
        name=body.name.strip(),
        start_date=date.fromisoformat(body.start_date) if body.start_date else None,
        end_date=date.fromisoformat(body.end_date) if body.end_date else None,
        is_active=body.is_active,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "code": item.code, "name": item.name,
            "start_date": item.start_date.isoformat() if item.start_date else None,
            "end_date": item.end_date.isoformat() if item.end_date else None,
            "is_active": item.is_active}


@router.patch("/master-data/academic-periods/{item_id}")
def update_academic_period(item_id: int, body: AcademicPeriodCreate, db: Session = Depends(get_db), actor: User = Depends(require_permission("master_data.manage"))):
    from datetime import date
    item = db.get(AcademicPeriod, item_id)
    if not item:
        raise HTTPException(404, "Periode akademik tidak ditemukan")
    item.code, item.name = body.code.strip(), body.name.strip()
    item.start_date = date.fromisoformat(body.start_date) if body.start_date else None
    item.end_date = date.fromisoformat(body.end_date) if body.end_date else None
    item.is_active = body.is_active
    db.commit()
    return {"id": item.id, "code": item.code, "name": item.name,
            "start_date": item.start_date.isoformat() if item.start_date else None,
            "end_date": item.end_date.isoformat() if item.end_date else None,
            "is_active": item.is_active}


@router.delete("/master-data/academic-periods/{item_id}")
def delete_academic_period(item_id: int, db: Session = Depends(get_db), actor: User = Depends(require_permission("master_data.manage"))):
    item = db.get(AcademicPeriod, item_id)
    if not item:
        raise HTTPException(404, "Periode akademik tidak ditemukan")
    db.delete(item)
    db.commit()
    return {"ok": True}


@router.post("/master-data/rack-locations")
def create_rack_location(body: RackLocationCreate, db: Session = Depends(get_db), actor: User = Depends(require_permission("master_data.manage"))):
    item = RackLocation(code=body.code.strip(), name=body.name.strip(), description=body.description)
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "code": item.code, "name": item.name, "description": item.description}


@router.patch("/master-data/rack-locations/{item_id}")
def update_rack_location(item_id: int, body: RackLocationCreate, db: Session = Depends(get_db), actor: User = Depends(require_permission("master_data.manage"))):
    item = db.get(RackLocation, item_id)
    if not item:
        raise HTTPException(404, "Lokasi rak tidak ditemukan")
    item.code, item.name, item.description = body.code.strip(), body.name.strip(), body.description
    db.commit()
    return {"id": item.id, "code": item.code, "name": item.name, "description": item.description}


@router.delete("/master-data/rack-locations/{item_id}")
def delete_rack_location(item_id: int, db: Session = Depends(get_db), actor: User = Depends(require_permission("master_data.manage"))):
    item = db.get(RackLocation, item_id)
    if not item:
        raise HTTPException(404, "Lokasi rak tidak ditemukan")
    db.delete(item)
    db.commit()
    return {"ok": True}


@router.get("/audit")
def audit_logs(db: Session = Depends(get_db), user: User = Depends(require_permission("audit.view"))):
    logs = db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(200)).all()
    return {
        "items": [
            {
                "id": l.id,
                "actor_id": l.actor_id,
                "actor_name": l.actor.name if l.actor else "Tidak Dikenal",
                "action": l.action,
                "entity_type": l.entity_type,
                "entity_id": l.entity_id,
                "detail": l.detail,
                "ip_address": l.ip_address,
                "created_at": l.created_at,
            }
            for l in logs
        ]
    }


@router.get("/settings")
def settings(db: Session = Depends(get_db), user: User = Depends(require_permission("settings.manage"))):
    return {"items": [{"id": s.id, "key": s.key, "value": s.value, "description": s.description}
                      for s in db.scalars(select(Setting).order_by(Setting.key)).all()]}


@router.put("/settings/{key}")
def update_setting(key: str, body: SettingUpdate, request: Request, db: Session = Depends(get_db), actor: User = Depends(require_permission("settings.manage"))):
    item = db.scalar(select(Setting).where(Setting.key == key))
    if not item:
        raise HTTPException(404, "Pengaturan tidak ditemukan")
    item.value = body.value
    db.commit()
    audit(db, actor, "UPDATE_SETTING", "settings", item.id, {"key": key}, request)
    db.commit()
    return {"key": item.key, "value": item.value}


@router.get("/server-status")
def server_status(db: Session = Depends(get_db), user: User = Depends(require_permission("dashboard.view"))):
    db.execute(select(func.now()))
    return {"database": "reachable", "uptime_seconds": int(time.monotonic() - started_at),
            "server_time": datetime.now(timezone.utc).isoformat()}
