from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from sqlalchemy import func, or_, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, selectinload

from ..core.audit import audit
from ..core.database import get_db
from ..core.document_access import is_faculty_member, record_access
from ..core.document_storage import delete_pdf, document_path, store_pdf
from ..core.security import optional_current_user, require_role
from ..models import DigitalCollection, StudyProgram, User

router = APIRouter(prefix="/digital-collections", tags=["digital-collections"])
STAFF_ROLES = ("admin", "pustakawan")
AccessLevel = Literal["public", "restricted", "external", "metadata_only"]
DOCUMENT_TYPE_LABELS = {
    "ebook": "E-Book",
    "ejournal": "Jurnal Ilmiah",
    "artikel": "Artikel Ilmiah",
    "prosiding": "Prosiding",
    "modul": "Modul Pembelajaran",
    "dokumen_akademik": "Dokumen Akademik",
    "referensi_penelitian": "Referensi Penelitian",
}
ACCESS_LABELS = {
    "public": "Akses Terbuka",
    "restricted": "Sivitas FT",
    "external": "Sumber eksternal",
    "metadata_only": "Metadata saja",
}


class DigitalCollectionInput(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    authors: str | None = Field(default=None, max_length=255)
    publication_year: int | None = Field(default=None, ge=0, le=9999)
    document_type: Literal[
        "ebook",
        "ejournal",
        "artikel",
        "prosiding",
        "modul",
        "dokumen_akademik",
        "referensi_penelitian",
    ]
    abstract: str | None = None
    study_program_id: int | None = None
    keywords: str | None = Field(default=None, max_length=500)
    access_level: AccessLevel = "public"
    external_url: str | None = Field(default=None, max_length=2048)

    @field_validator("title")
    @classmethod
    def normalize_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Judul dokumen tidak boleh kosong")
        return value

    @field_validator("authors", "keywords")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        return value.strip() or None if value is not None else None

    @field_validator("external_url")
    @classmethod
    def validate_external_url(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        value = value.strip()
        parsed = urlsplit(value)
        if parsed.scheme != "https" or not parsed.hostname:
            raise ValueError("Tautan sumber eksternal harus menggunakan HTTPS")
        return value

    @model_validator(mode="after")
    def validate_access_source(self):
        if self.access_level == "external" and not self.external_url:
            raise ValueError("Tautan sumber wajib diisi untuk akses eksternal")
        if self.access_level != "external" and self.external_url:
            raise ValueError("Tautan eksternal hanya boleh diisi untuk akses eksternal")
        return self


class StudyProgramOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


def _access_info(item: DigitalCollection, user: User | None) -> dict:
    is_member = is_faculty_member(user)
    requires_login = item.access_level == "restricted" and not is_member
    can_read_file = item.access_level == "public" or (
        item.access_level == "restricted" and is_member
    )
    return {
        "access_level": item.access_level,
        "access_label": ACCESS_LABELS.get(item.access_level, item.access_level),
        "requires_login": requires_login,
        "can_preview": can_read_file and bool(item.file_key),
        "can_download": can_read_file and bool(item.file_key),
        "can_view_abstract": item.access_level != "restricted" or is_member,
        "can_open_external": item.access_level == "external",
        "external_url": item.external_url if item.access_level == "external" else None,
        "message": (
            "Masuk dengan akun warga Fakultas Teknik untuk mengakses dokumen."
            if requires_login
            else "Dokumen hanya menampilkan metadata."
            if item.access_level == "metadata_only"
            else None
        ),
    }


def _out(item: DigitalCollection, user: User | None) -> dict:
    return {
        "id": item.id,
        "title": item.title,
        "authors": item.authors,
        "publication_year": item.publication_year,
        "document_type": item.document_type,
        "document_type_label": DOCUMENT_TYPE_LABELS.get(item.document_type, item.document_type),
        "abstract": item.abstract if _access_info(item, user)["can_view_abstract"] else None,
        "study_program_id": item.study_program_id,
        "study_program": (
            {"id": item.study_program.id, "name": item.study_program.name}
            if item.study_program
            else None
        ),
        "keywords": item.keywords,
        "access_level": item.access_level,
        "access_label": ACCESS_LABELS.get(item.access_level, item.access_level),
        "external_url": item.external_url if item.access_level == "external" else None,
        "original_filename": item.original_filename,
        "file_format": Path(item.original_filename).suffix.lstrip(".").upper() if item.original_filename else ("PDF" if item.file_key else None),
        "file_size": item.file_size,
        "has_file": bool(item.file_key),
        "is_archived": item.is_archived,
        "created_at": item.created_at,
        "updated_at": item.updated_at,
        "access": _access_info(item, user),
    }


def _get_collection(
    db: Session, collection_id: int, user: User | None
) -> DigitalCollection:
    item = db.scalar(
        select(DigitalCollection)
        .options(selectinload(DigitalCollection.study_program))
        .where(DigitalCollection.id == collection_id)
    )
    if not item or (item.is_archived and (not user or user.role.name not in STAFF_ROLES)):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Koleksi digital tidak ditemukan")
    return item


def _validate_program(db: Session, program_id: int | None) -> None:
    if program_id is not None and db.get(StudyProgram, program_id) is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Program studi tidak ditemukan")


@router.get("")
def list_collections(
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
    stmt = select(DigitalCollection).options(
        selectinload(DigitalCollection.study_program)
    )
    if not include_archived:
        stmt = stmt.where(DigitalCollection.is_archived.is_(False))
    if q and q.strip():
        term = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                DigitalCollection.title.ilike(term),
                DigitalCollection.authors.ilike(term),
                DigitalCollection.abstract.ilike(term),
                DigitalCollection.keywords.ilike(term),
            )
        )
    if study_program_id is not None:
        stmt = stmt.where(DigitalCollection.study_program_id == study_program_id)
    if document_type:
        stmt = stmt.where(DigitalCollection.document_type == document_type)
    if publication_year is not None:
        stmt = stmt.where(DigitalCollection.publication_year == publication_year)
    if access_level:
        stmt = stmt.where(DigitalCollection.access_level == access_level)

    count_stmt = select(func.count()).select_from(stmt.order_by(None).subquery())
    total = db.scalar(count_stmt) or 0
    items = db.scalars(
        stmt.order_by(DigitalCollection.created_at.desc(), DigitalCollection.id.desc())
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


@router.get("/filters", response_model=dict)
def get_digital_filters(db: Session = Depends(get_db)):
    programs = db.scalars(
        select(StudyProgram)
        .where(StudyProgram.is_active.is_(True))
        .order_by(StudyProgram.name.asc())
    ).all()
    years = db.scalars(
        select(DigitalCollection.publication_year)
        .where(DigitalCollection.is_archived.is_(False), DigitalCollection.publication_year.is_not(None))
        .distinct()
        .order_by(DigitalCollection.publication_year.desc())
    ).all()

    return {
        "study_programs": [{"id": p.id, "name": p.name} for p in programs],
        "document_types": [
            {"value": k, "label": v} for k, v in DOCUMENT_TYPE_LABELS.items()
        ],
        "publication_years": [int(y) for y in years],
    }


@router.get("/{collection_id}/access")
def check_collection_access(
    collection_id: int,
    request: Request,
    user: User | None = Depends(optional_current_user),
    db: Session = Depends(get_db),
):
    item = _get_collection(db, collection_id, user)
    access = _access_info(item, user)
    outcome = "allowed" if access["can_preview"] or access["can_open_external"] else (
        "login_required" if access["requires_login"] else "metadata_only"
    )
    record_access(
        db, request, user, "digital_collection", item.id, "ACCESS_CHECK", outcome
    )
    return access


@router.get("/{collection_id}")
def get_collection(
    collection_id: int,
    request: Request,
    user: User | None = Depends(optional_current_user),
    db: Session = Depends(get_db),
):
    item = _get_collection(db, collection_id, user)
    record_access(
        db, request, user, "digital_collection", item.id, "METADATA_VIEW", "allowed"
    )
    return _out(item, user)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_collection(
    body: DigitalCollectionInput,
    request: Request,
    user: User = Depends(require_role(*STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    _validate_program(db, body.study_program_id)
    item = DigitalCollection(
        **body.model_dump(),
        created_by=user.id,
    )
    db.add(item)
    db.flush()
    audit(db, user, "CREATE_DIGITAL_COLLECTION", "digital_collections", item.id,
          {"title": item.title, "access_level": item.access_level}, request)
    db.commit()
    db.refresh(item)
    return _out(_get_collection(db, item.id, user), user)


@router.put("/{collection_id}")
def update_collection(
    collection_id: int,
    body: DigitalCollectionInput,
    request: Request,
    user: User = Depends(require_role(*STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    item = _get_collection(db, collection_id, user)
    if item.is_archived:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Koleksi digital tidak ditemukan")
    _validate_program(db, body.study_program_id)
    previous_file_key = item.file_key if body.access_level == "external" else None
    data = body.model_dump()
    for key, value in data.items():
        setattr(item, key, value)
    if previous_file_key:
        item.file_key = None
        item.original_filename = None
        item.file_size = None
    audit(db, user, "UPDATE_DIGITAL_COLLECTION", "digital_collections", item.id,
          {"title": item.title, "access_level": item.access_level,
           "removed_file": bool(previous_file_key)}, request)
    db.commit()
    if previous_file_key:
        delete_pdf(previous_file_key)
    db.refresh(item)
    return _out(_get_collection(db, item.id, user), user)


@router.post("/{collection_id}/file", status_code=status.HTTP_200_OK)
async def upload_collection_file(
    collection_id: int,
    request: Request,
    file: UploadFile = File(...),
    user: User = Depends(require_role(*STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    item = _get_collection(db, collection_id, user)
    if item.is_archived:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Koleksi digital tidak ditemukan")
    if item.access_level == "external":
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Koleksi eksternal menggunakan tautan sumber, bukan unggahan berkas",
        )
    file_key, filename, file_size = await store_pdf(file)
    previous_key = item.file_key
    item.file_key = file_key
    item.original_filename = filename
    item.file_size = file_size
    try:
        audit(db, user, "UPLOAD_DIGITAL_DOCUMENT", "digital_collections", item.id,
              {"filename": filename, "file_size": file_size}, request)
        db.commit()
    except SQLAlchemyError:
        delete_pdf(file_key)
        raise
    if previous_key:
        delete_pdf(previous_key)
    db.refresh(item)
    return _out(_get_collection(db, item.id, user), user)


@router.get("/{collection_id}/file")
def get_collection_file(
    collection_id: int,
    request: Request,
    inline: bool = False,
    user: User | None = Depends(optional_current_user),
    db: Session = Depends(get_db),
):
    item = _get_collection(db, collection_id, user)
    access = _access_info(item, user)
    if not access["can_preview"]:
        outcome = "login_required" if access["requires_login"] else "denied"
        record_access(
            db, request, user, "digital_collection", item.id,
            "DENIED", outcome,
        )
        if access["requires_login"]:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, access["message"])
        if item.access_level == "external":
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "Dokumen tersedia melalui tautan sumber eksternal",
            )
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Dokumen ini tidak menyediakan akses berkas")
    path = document_path(item.file_key)
    if path is None or not path.is_file():
        record_access(
            db, request, user, "digital_collection", item.id,
            "DENIED", "file_missing",
        )
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Berkas PDF tidak ditemukan")
    record_access(
        db,
        request,
        user,
        "digital_collection",
        item.id,
        "PREVIEW" if inline else "DOWNLOAD",
        "allowed",
    )
    return FileResponse(
        path,
        media_type="application/pdf",
        filename=item.original_filename or "dokumen.pdf",
        content_disposition_type="inline" if inline else "attachment",
        headers={
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "sandbox",
            "Cache-Control": "private, no-store",
        },
    )


@router.delete("/{collection_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_collection(
    collection_id: int,
    request: Request,
    user: User = Depends(require_role(*STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    item = _get_collection(db, collection_id, user)
    if item.is_archived:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Koleksi digital tidak ditemukan")
    item.is_archived = True
    audit(db, user, "ARCHIVE_DIGITAL_COLLECTION", "digital_collections", item.id,
          {"title": item.title}, request)
    db.commit()
