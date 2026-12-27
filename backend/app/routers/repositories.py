from typing import Literal

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import func, or_, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, selectinload

from ..core.audit import audit
from ..core.database import get_db
from ..core.document_access import is_faculty_member, record_access
from ..core.document_storage import delete_pdf, document_path, store_pdf
from ..core.security import optional_current_user, require_role
from ..models import Repository, StudyProgram, User

router = APIRouter(prefix="/repositories", tags=["repositories"])
STAFF_ROLES = ("admin", "pustakawan")
AccessLevel = Literal["full_access", "restricted", "metadata_only", "abstract_only"]


class RepositoryInput(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    author_name: str = Field(min_length=1, max_length=150)
    student_number: str | None = Field(default=None, max_length=30)
    supervisor_name: str | None = Field(default=None, max_length=150)
    study_program_id: int | None = None
    publication_year: int | None = Field(default=None, ge=0, le=9999)
    document_type: Literal[
        "skripsi", "tugas_akhir", "laporan_penelitian", "publikasi_dosen",
        "prosiding", "karya_ilmiah_mahasiswa", "tesis",
    ]
    abstract: str | None = None
    keywords: str | None = Field(default=None, max_length=500)
    access_level: AccessLevel = "full_access"

    @field_validator("title", "author_name")
    @classmethod
    def normalize_required_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Kolom wajib tidak boleh kosong")
        return value

    @field_validator("student_number", "supervisor_name", "keywords")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        return value.strip() or None if value is not None else None


class RepositoryMetadataInput(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    author_name: str = Field(min_length=1, max_length=150)
    student_number: str | None = Field(default=None, max_length=30)
    supervisor_name: str | None = Field(default=None, max_length=150)
    study_program_id: int | None = None
    publication_year: int | None = Field(default=None, ge=0, le=9999)
    document_type: Literal[
        "skripsi", "tugas_akhir", "laporan_penelitian", "publikasi_dosen",
        "prosiding", "karya_ilmiah_mahasiswa", "tesis",
    ]
    abstract: str | None = None
    keywords: str | None = Field(default=None, max_length=500)

    @field_validator("title", "author_name")
    @classmethod
    def normalize_required_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Kolom wajib tidak boleh kosong")
        return value

    @field_validator("student_number", "supervisor_name", "keywords")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        return value.strip() or None if value is not None else None


class RepositoryAccessInput(BaseModel):
    access_level: AccessLevel


def _access_info(item: Repository, user: User | None) -> dict:
    is_member = is_faculty_member(user)
    requires_login = item.access_level == "restricted" and not is_member
    can_read_file = item.access_level == "full_access" or (
        item.access_level == "restricted" and is_member
    )
    return {
        "access_level": item.access_level,
        "requires_login": requires_login,
        "can_preview": can_read_file and bool(item.file_key),
        "can_download": can_read_file and bool(item.file_key),
        "can_view_abstract": item.access_level in {"full_access", "abstract_only"}
        or (item.access_level == "restricted" and is_member),
        "message": (
            "Masuk dengan akun warga Fakultas Teknik untuk mengakses dokumen."
            if requires_login
            else "Hanya abstrak yang dapat diakses."
            if item.access_level == "abstract_only"
            else "Dokumen hanya menampilkan metadata."
            if item.access_level == "metadata_only"
            else None
        ),
    }


def _out(item: Repository, user: User | None) -> dict:
    is_member = is_faculty_member(user)
    access = _access_info(item, user)
    result = {
        "id": item.id,
        "title": item.title,
        "author_name": item.author_name,
        "supervisor_name": item.supervisor_name,
        "study_program_id": item.study_program_id,
        "study_program": (
            {"id": item.study_program.id, "name": item.study_program.name}
            if item.study_program
            else None
        ),
        "publication_year": item.publication_year,
        "document_type": item.document_type,
        "abstract": item.abstract if access["can_view_abstract"] else None,
        "keywords": item.keywords,
        "access_level": item.access_level,
        "original_filename": item.original_filename,
        "file_size": item.file_size,
        "has_file": bool(item.file_key),
        "is_archived": item.is_archived,
        "created_at": item.created_at,
        "updated_at": item.updated_at,
        "access": access,
    }
    if is_member:
        result["student_number"] = item.student_number
    return result


def _get_repository(db: Session, repository_id: int, user: User | None) -> Repository:
    item = db.scalar(
        select(Repository)
        .options(selectinload(Repository.study_program))
        .where(Repository.id == repository_id)
    )
    if not item or (item.is_archived and (not user or user.role.name not in STAFF_ROLES)):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Karya ilmiah tidak ditemukan")
    return item


def _validate_program(db: Session, program_id: int | None) -> None:
    if program_id is not None and db.get(StudyProgram, program_id) is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Program studi tidak ditemukan")


@router.get("")
def list_repositories(
    q: str | None = None,
    study_program_id: int | None = Query(default=None, gt=0),
    document_type: str | None = None,
    publication_year: int | None = Query(default=None, ge=0, le=9999),
    access_level: AccessLevel | None = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, ge=1, le=100),
    include_archived: bool = False,
    user: User | None = Depends(optional_current_user),
    db: Session = Depends(get_db),
):
    if include_archived and (not user or user.role.name not in STAFF_ROLES):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Hanya petugas yang dapat melihat arsip")
    stmt = select(Repository).options(selectinload(Repository.study_program))
    if not include_archived:
        stmt = stmt.where(Repository.is_archived.is_(False))
    if q and q.strip():
        term = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Repository.title.ilike(term),
                Repository.author_name.ilike(term),
                Repository.supervisor_name.ilike(term),
                Repository.abstract.ilike(term),
                Repository.keywords.ilike(term),
            )
        )
    if study_program_id is not None:
        stmt = stmt.where(Repository.study_program_id == study_program_id)
    if document_type:
        stmt = stmt.where(Repository.document_type == document_type)
    if publication_year is not None:
        stmt = stmt.where(Repository.publication_year == publication_year)
    if access_level:
        stmt = stmt.where(Repository.access_level == access_level)

    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0
    items = db.scalars(
        stmt.order_by(Repository.created_at.desc(), Repository.id.desc())
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    return {
        "items": [_out(item, user) for item in items],
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit,
    }


@router.get("/{repository_id}/access")
def check_repository_access(
    repository_id: int,
    request: Request,
    user: User | None = Depends(optional_current_user),
    db: Session = Depends(get_db),
):
    item = _get_repository(db, repository_id, user)
    access = _access_info(item, user)
    outcome = (
        "allowed"
        if access["can_preview"] or access["can_view_abstract"]
        else "login_required"
        if access["requires_login"]
        else "metadata_only"
    )
    record_access(
        db, request, user, "repository", item.id, "ACCESS_CHECK", outcome
    )
    return access


@router.get("/{repository_id}")
def get_repository(
    repository_id: int,
    request: Request,
    user: User | None = Depends(optional_current_user),
    db: Session = Depends(get_db),
):
    item = _get_repository(db, repository_id, user)
    record_access(db, request, user, "repository", item.id, "METADATA_VIEW", "allowed")
    return _out(item, user)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_repository(
    body: RepositoryInput,
    request: Request,
    user: User = Depends(require_role(*STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    _validate_program(db, body.study_program_id)
    item = Repository(**body.model_dump(), created_by=user.id)
    db.add(item)
    db.flush()
    audit(db, user, "CREATE_REPOSITORY", "repositories", item.id,
          {"title": item.title, "access_level": item.access_level}, request)
    db.commit()
    db.refresh(item)
    return _out(_get_repository(db, item.id, user), user)


@router.put("/{repository_id}")
def update_repository(
    repository_id: int,
    body: RepositoryMetadataInput,
    request: Request,
    user: User = Depends(require_role(*STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    item = _get_repository(db, repository_id, user)
    if item.is_archived:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Karya ilmiah tidak ditemukan")
    _validate_program(db, body.study_program_id)
    data = body.model_dump()
    for key, value in data.items():
        setattr(item, key, value)
    audit(db, user, "UPDATE_REPOSITORY", "repositories", item.id,
          {"title": item.title}, request)
    db.commit()
    db.refresh(item)
    return _out(_get_repository(db, item.id, user), user)


@router.patch("/{repository_id}/access")
def update_repository_access(
    repository_id: int,
    body: RepositoryAccessInput,
    request: Request,
    user: User = Depends(require_role(*STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    item = _get_repository(db, repository_id, user)
    if item.is_archived:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Karya ilmiah tidak ditemukan")
    previous_level = item.access_level
    item.access_level = body.access_level
    audit(db, user, "UPDATE_REPOSITORY_ACCESS", "repositories", item.id,
          {"from": previous_level, "to": item.access_level}, request)
    db.commit()
    db.refresh(item)
    return _out(_get_repository(db, item.id, user), user)


@router.post("/{repository_id}/file")
async def upload_repository_file(
    repository_id: int,
    request: Request,
    file: UploadFile = File(...),
    user: User = Depends(require_role(*STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    item = _get_repository(db, repository_id, user)
    if item.is_archived:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Karya ilmiah tidak ditemukan")
    file_key, filename, file_size = await store_pdf(file)
    previous_key = item.file_key
    item.file_key = file_key
    item.original_filename = filename
    item.file_size = file_size
    try:
        audit(db, user, "UPLOAD_REPOSITORY_DOCUMENT", "repositories", item.id,
              {"filename": filename, "file_size": file_size}, request)
        db.commit()
    except SQLAlchemyError:
        delete_pdf(file_key)
        raise
    if previous_key:
        delete_pdf(previous_key)
    db.refresh(item)
    return _out(_get_repository(db, item.id, user), user)


@router.get("/{repository_id}/file")
def get_repository_file(
    repository_id: int,
    request: Request,
    inline: bool = False,
    user: User | None = Depends(optional_current_user),
    db: Session = Depends(get_db),
):
    item = _get_repository(db, repository_id, user)
    access = _access_info(item, user)
    if not access["can_preview"]:
        outcome = "login_required" if access["requires_login"] else "denied"
        record_access(db, request, user, "repository", item.id, "DENIED", outcome)
        if access["requires_login"]:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, access["message"])
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Hak akses tidak mengizinkan pengambilan berkas")
    path = document_path(item.file_key)
    if path is None or not path.is_file():
        record_access(db, request, user, "repository", item.id, "DENIED", "file_missing")
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Berkas PDF tidak ditemukan")
    record_access(
        db,
        request,
        user,
        "repository",
        item.id,
        "PREVIEW" if inline else "DOWNLOAD",
        "allowed",
    )
    return FileResponse(
        path,
        media_type="application/pdf",
        filename=item.original_filename or "karya-ilmiah.pdf",
        content_disposition_type="inline" if inline else "attachment",
        headers={
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "sandbox",
            "Cache-Control": "private, no-store",
        },
    )


@router.delete("/{repository_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_repository(
    repository_id: int,
    request: Request,
    user: User = Depends(require_role(*STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    item = _get_repository(db, repository_id, user)
    if item.is_archived:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Karya ilmiah tidak ditemukan")
    item.is_archived = True
    audit(db, user, "ARCHIVE_REPOSITORY", "repositories", item.id,
          {"title": item.title}, request)
    db.commit()
