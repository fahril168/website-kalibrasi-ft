from datetime import datetime
from pathlib import Path
import mimetypes
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..core.config import settings
from ..core.database import get_db
from ..core.security import current_user, require_role
from ..models import Clearance, ClearanceDocument, User
from ..services import clearances as clearance_service
from ..services.notifications import create_notification

router = APIRouter(prefix="/clearances", tags=["clearances"])


class ClearanceCreate(BaseModel):
    purpose: str | None = None


class NotesUpdate(BaseModel):
    notes: str | None = None


class IssueRequest(BaseModel):
    letter_number: str | None = None


def out(clearance: Clearance):
    return {
        "id": clearance.id,
        "reference_number": clearance.reference_number,
        "status": clearance.status,
        "purpose": clearance.purpose,
        "notes": clearance.notes,
        "letter_number": clearance.letter_number,
        "verification_code": clearance.verification_code,
        "issued_at": clearance.issued_at,
        "submitted_at": clearance.submitted_at,
        "archived_at": clearance.archived_at,
        "student_name": clearance.user.name if clearance.user else None,
        "student_number": clearance.user.student_number if clearance.user else None,
        "study_program": clearance.user.study_program.name if clearance.user and clearance.user.study_program else None,
        "documents": [
            {
                "id": doc.id,
                "original_filename": doc.original_filename,
                "mime_type": doc.mime_type,
            }
            for doc in (clearance.documents or [])
        ],
    }


@router.post("")
def create(body: ClearanceCreate, db: Session = Depends(get_db), user: User = Depends(require_role("mahasiswa"))):
    existing = db.scalar(
        select(Clearance).where(Clearance.user_id == user.id, Clearance.status.notin_(["Rejected", "Cancelled"])).limit(1)
    )
    if existing:
        raise HTTPException(409, "Masih ada pengajuan bebas pustaka aktif")
    year = datetime.now().year
    reference = f"BP-{year}-{uuid.uuid4().hex[:8].upper()}"
    clearance = Clearance(user_id=user.id, reference_number=reference, status="Draft", purpose=body.purpose)
    db.add(clearance)
    db.commit()
    db.refresh(clearance)
    return out(clearance)


@router.get("/my")
def my(db: Session = Depends(get_db), user: User = Depends(current_user)):
    items = db.scalars(select(Clearance).where(Clearance.user_id == user.id).order_by(Clearance.id.desc())).all()
    return {"items": [out(item) for item in items]}


@router.get("")
def list_clearances(db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    items = db.scalars(select(Clearance).order_by(Clearance.id.desc())).all()
    return {"items": [out(item) for item in items]}


@router.get("/verification-queue")
def verification_queue(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(require_role("pustakawan", "admin")),
):
    filters = (
        Clearance.status.in_(["Submitted", "Under Verification", "Revision Required"]),
        Clearance.archived_at.is_(None),
    )
    total = db.scalar(select(func.count(Clearance.id)).where(*filters)) or 0
    items = db.scalars(
        select(Clearance)
        .where(*filters)
        .order_by(Clearance.submitted_at.desc(), Clearance.id.desc())
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    return {
        "items": [{**out(item), "obligations": clearance_service.obligations(db, item.user_id)} for item in items],
        "page": page,
        "limit": limit,
        "total": total,
        "pages": (total + limit - 1) // limit,
    }


@router.get("/issuance")
def issuance_queue(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(require_role("pustakawan", "admin")),
):
    filters = (
        Clearance.status.in_(["Approved", "Issued"]),
        Clearance.archived_at.is_(None),
    )
    total = db.scalar(select(func.count(Clearance.id)).where(*filters)) or 0
    items = db.scalars(
        select(Clearance)
        .where(*filters)
        .order_by(Clearance.updated_at.desc(), Clearance.id.desc())
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    return {
        "items": [out(item) for item in items],
        "page": page,
        "limit": limit,
        "total": total,
        "pages": (total + limit - 1) // limit,
    }


def public_verification_out(clearance: Clearance):
    return {
        "valid": True,
        "status": "Issued",
        "letter_number": clearance.letter_number,
        "issued_at": clearance.issued_at,
        "student_name": clearance.user.name,
        "student_number": clearance.user.student_number,
        "study_program": clearance.user.study_program.name if clearance.user.study_program else None,
    }


@router.get("/verify")
def verify_by_identifier(
    identifier: str = Query(..., min_length=1, max_length=100),
    db: Session = Depends(get_db),
):
    identifier = identifier.strip()
    clearance = db.scalar(
        select(Clearance).where(
            or_(
                Clearance.verification_code == identifier,
                Clearance.letter_number == identifier,
            )
        )
    )
    if not clearance or clearance.status != "Issued" or clearance.archived_at:
        raise HTTPException(404, "Surat tidak ditemukan atau tidak berlaku")
    return public_verification_out(clearance)


@router.get("/verify/{code}")
def verify_public(code: str, db: Session = Depends(get_db)):
    clearance = db.scalar(select(Clearance).where(Clearance.verification_code == code))
    if not clearance or clearance.status != "Issued" or clearance.archived_at:
        raise HTTPException(404, "Kode verifikasi tidak valid")
    return public_verification_out(clearance)


@router.get("/{clearance_id}")
def detail(clearance_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    clearance = db.get(Clearance, clearance_id)
    if not clearance:
        raise HTTPException(404, "Pengajuan tidak ditemukan")
    if user.role.name == "mahasiswa" and clearance.user_id != user.id:
        raise HTTPException(403, "Anda tidak dapat melihat pengajuan ini")
    if user.role.name not in ("mahasiswa", "pustakawan", "admin"):
        raise HTTPException(403, "Anda tidak memiliki akses")
    return out(clearance)


@router.post("/{clearance_id}/submit")
def submit(clearance_id: int, db: Session = Depends(get_db), user: User = Depends(require_role("mahasiswa"))):
    clearance = db.get(Clearance, clearance_id)
    if not clearance or clearance.user_id != user.id:
        raise HTTPException(404, "Pengajuan tidak ditemukan")
    result = clearance_service.submit(db, clearance)
    create_notification(db, user.id, "clearance_submitted", "Pengajuan bebas pustaka diproses", clearance.reference_number, f"/bebas-pustaka")
    db.commit()
    return out(result)


@router.post("/{clearance_id}/documents")
def upload_document(clearance_id: int, file: UploadFile = File(...), db: Session = Depends(get_db), user: User = Depends(require_role("mahasiswa"))):
    clearance = db.get(Clearance, clearance_id)
    if not clearance or clearance.user_id != user.id:
        raise HTTPException(404, "Pengajuan tidak ditemukan")
    if clearance.status not in ("Draft", "Revision Required"):
        raise HTTPException(409, "Dokumen tidak dapat diunggah pada status ini")
    filename = Path(file.filename or "persyaratan").name
    content = file.file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(413, "Ukuran persyaratan melebihi 10 MB")
    if file.content_type not in ("application/pdf", "image/jpeg", "image/png"):
        raise HTTPException(415, "Format persyaratan harus PDF/JPG/PNG")
    if file.content_type == "application/pdf" and not content.startswith(b"%PDF-"):
        raise HTTPException(415, "Isi PDF tidak valid")

    storage = settings.uploads_dir / "clearance_documents"
    storage.mkdir(parents=True, exist_ok=True)
    key = uuid.uuid4().hex
    (storage / key).write_bytes(content)
    document = ClearanceDocument(
        clearance_id=clearance.id,
        original_filename=filename,
        file_key=key,
        mime_type=file.content_type,
        file_size=len(content),
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    return {"id": document.id, "original_filename": document.original_filename}


@router.get("/{clearance_id}/documents/{document_id}")
def download_document(
    clearance_id: int,
    document_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    clearance = db.get(Clearance, clearance_id)
    document = db.get(ClearanceDocument, document_id)
    if not clearance or not document or document.clearance_id != clearance.id:
        raise HTTPException(404, "Dokumen tidak ditemukan")
    if user.role.name == "mahasiswa" and clearance.user_id != user.id:
        raise HTTPException(403, "Anda tidak dapat melihat dokumen ini")
    if user.role.name not in ("mahasiswa", "pustakawan", "admin"):
        raise HTTPException(403, "Anda tidak memiliki akses")
    path = settings.uploads_dir / "clearance_documents" / document.file_key
    if not path.exists():
        raise HTTPException(404, "Arsip dokumen tidak ditemukan")
    return FileResponse(
        path,
        media_type=document.mime_type,
        filename=Path(document.original_filename).name,
        content_disposition_type="inline",
    )


@router.patch("/{clearance_id}/verify")
def verify(clearance_id: int, body: NotesUpdate, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    clearance = db.get(Clearance, clearance_id)
    if not clearance:
        raise HTTPException(404, "Pengajuan tidak ditemukan")
    result = clearance_service.verify(db, clearance, body.notes)
    create_notification(db, clearance.user_id, "clearance_update", "Pengajuan bebas pustaka diperbarui", result.status, "/bebas-pustaka")
    db.commit()
    return out(result)


@router.patch("/{clearance_id}/approve")
def approve(clearance_id: int, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    clearance = db.get(Clearance, clearance_id)
    if not clearance:
        raise HTTPException(404, "Pengajuan tidak ditemukan")
    return out(clearance_service.approve(db, clearance))


@router.patch("/{clearance_id}/reject")
def reject(clearance_id: int, body: NotesUpdate, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    clearance = db.get(Clearance, clearance_id)
    if not clearance:
        raise HTTPException(404, "Pengajuan tidak ditemukan")
    return out(clearance_service.reject(db, clearance, body.notes))


@router.post("/{clearance_id}/cancel")
def cancel(clearance_id: int, body: NotesUpdate | None = None, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    clearance = db.get(Clearance, clearance_id)
    if not clearance:
        raise HTTPException(404, "Pengajuan tidak ditemukan")
    result = clearance_service.cancel(db, clearance, body.notes if body else None)
    create_notification(db, clearance.user_id, "clearance_update", "Pengajuan bebas pustaka dibatalkan",
                        result.notes or result.reference_number, "/bebas-pustaka")
    db.commit()
    return out(result)


@router.get("/{clearance_id}/preview")
def preview(clearance_id: int, letter_number: str | None = None, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    clearance = db.get(Clearance, clearance_id)
    if not clearance:
        raise HTTPException(404, "Pengajuan tidak ditemukan")
    if clearance.status != "Approved":
        raise HTTPException(409, "Pratinjau surat hanya tersedia untuk pengajuan Approved")
    suggested = clearance_service.normalize_letter_number(letter_number) or clearance_service.letter_number(db)
    path, number, _ = clearance_service.generate_letter(db, clearance, number=suggested)
    content = path.read_bytes()
    path.unlink(missing_ok=True)
    return Response(
        content,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'inline; filename="{clearance_service.safe_letter_filename(number)}.pdf"',
            "X-Letter-Number": number,
        },
    )


@router.post("/{clearance_id}/issue")
def issue(clearance_id: int, body: IssueRequest | None = None, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    clearance = db.get(Clearance, clearance_id)
    if not clearance:
        raise HTTPException(404, "Pengajuan tidak ditemukan")
    blockers = clearance_service.obligations(db, clearance.user_id)
    if blockers:
        raise HTTPException(409, "; ".join(blockers))
    if clearance.status != "Approved":
        raise HTTPException(409, "Surat hanya dapat diterbitkan untuk pengajuan Approved")
    requested = clearance_service.normalize_letter_number(body.letter_number if body else None)
    if requested and clearance_service.letter_number_exists(db, requested):
        raise HTTPException(409, "Nomor surat sudah digunakan")
    path, number, code = clearance_service.generate_letter(db, clearance, number=requested)
    clearance.letter_number = number
    clearance.verification_code = code
    clearance.letter_file_key = path.name
    clearance.status = "Issued"
    clearance.issued_at = clearance_service.makassar_now()
    create_notification(db, clearance.user_id, "clearance_issued", "Surat bebas pustaka diterbitkan", clearance.letter_number or "", f"/bebas-pustaka")
    try:
        db.commit()
    except Exception:
        db.rollback()
        path.unlink(missing_ok=True)
        raise
    db.refresh(clearance)
    return out(clearance)


@router.get("/{clearance_id}/letter")
def letter(clearance_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    clearance = db.get(Clearance, clearance_id)
    if not clearance:
        raise HTTPException(404, "Pengajuan tidak ditemukan")
    if user.role.name == "mahasiswa" and clearance.user_id != user.id:
        raise HTTPException(403, "Anda tidak dapat mengunduh surat ini")
    if clearance.status != "Issued" or not clearance.letter_file_key:
        raise HTTPException(404, "Surat belum diterbitkan")
    path = settings.uploads_dir / "clearance_letters" / clearance.letter_file_key
    if not path.exists():
        raise HTTPException(404, "Arsip surat tidak ditemukan")
    return FileResponse(path, media_type="application/pdf",
                        filename=f"{clearance_service.safe_letter_filename(clearance.letter_number)}.pdf")


@router.patch("/{clearance_id}/archive")
def archive(clearance_id: int, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    clearance = db.get(Clearance, clearance_id)
    if not clearance:
        raise HTTPException(404, "Pengajuan tidak ditemukan")
    clearance.archived_at = clearance_service.makassar_now()
    db.commit()
    return out(clearance)
