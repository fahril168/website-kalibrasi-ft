from pathlib import Path
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.config import settings
from ..core.database import get_db
from ..core.features import require_circulation_features
from ..core.security import current_user, require_role
from ..models import Consultation, ConsultationMessage, User
from ..services.notifications import create_notification

router = APIRouter(
    prefix="/consultations",
    tags=["consultations"],
    dependencies=[Depends(require_circulation_features)],
)


class ConsultationCreate(BaseModel):
    category: str
    title: str
    description: str


class MessageCreate(BaseModel):
    body: str


class StatusUpdate(BaseModel):
    status: str


def can_access(ticket: Consultation, user: User) -> bool:
    return user.role.name in ("pustakawan", "admin") or ticket.user_id == user.id


def out(ticket: Consultation, db: Session):
    messages = db.scalars(select(ConsultationMessage).where(ConsultationMessage.consultation_id == ticket.id).order_by(ConsultationMessage.id)).all()
    return {
        "id": ticket.id,
        "category": ticket.category,
        "title": ticket.title,
        "description": ticket.description,
        "status": ticket.status,
        "created_at": ticket.created_at,
        "messages": [
            {"id": m.id, "sender_id": m.sender_id, "body": m.body, "attachment_filename": m.attachment_filename, "created_at": m.created_at}
            for m in messages
        ],
    }


@router.post("")
def create(body: ConsultationCreate, db: Session = Depends(get_db), user: User = Depends(require_role("mahasiswa"))):
    ticket = Consultation(user_id=user.id, category=body.category, title=body.title, description=body.description)
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return out(ticket, db)


@router.get("/my")
def my(db: Session = Depends(get_db), user: User = Depends(current_user)):
    tickets = db.scalars(select(Consultation).where(Consultation.user_id == user.id).order_by(Consultation.id.desc())).all()
    return {"items": [out(ticket, db) for ticket in tickets]}


@router.get("")
def staff_list(db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    tickets = db.scalars(select(Consultation).order_by(Consultation.id.desc())).all()
    return {"items": [out(ticket, db) for ticket in tickets]}


@router.get("/{ticket_id}")
def detail(ticket_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    ticket = db.get(Consultation, ticket_id)
    if not ticket:
        raise HTTPException(404, "Tiket tidak ditemukan")
    if not can_access(ticket, user):
        raise HTTPException(403, "Anda tidak dapat membuka tiket ini")
    return out(ticket, db)


@router.post("/{ticket_id}/messages")
def message(ticket_id: int, body: MessageCreate, db: Session = Depends(get_db), user: User = Depends(current_user)):
    ticket = db.get(Consultation, ticket_id)
    if not ticket:
        raise HTTPException(404, "Tiket tidak ditemukan")
    if not can_access(ticket, user):
        raise HTTPException(403, "Anda tidak dapat membuka tiket ini")
    item = ConsultationMessage(consultation_id=ticket.id, sender_id=user.id, body=body.body)
    db.add(item)
    if user.role.name in ("pustakawan", "admin"):
        ticket.status = "Answered"
        create_notification(db, ticket.user_id, "consultation_reply", "Balasan konsultasi tersedia", ticket.title, f"/konsultasi-pustakawan/{ticket.id}")
    db.commit()
    return out(ticket, db)


@router.post("/{ticket_id}/messages/upload")
async def message_upload(ticket_id: int, file: UploadFile = File(...), db: Session = Depends(get_db), user: User = Depends(current_user)):
    ticket = db.get(Consultation, ticket_id)
    if not ticket or not can_access(ticket, user):
        raise HTTPException(403 if ticket else 404, "Tiket tidak dapat diakses")
    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(413, "Lampiran melebihi 5 MB")
    storage = settings.uploads_dir / "consultation_attachments"
    storage.mkdir(parents=True, exist_ok=True)
    key = uuid.uuid4().hex
    (storage / key).write_bytes(content)
    item = ConsultationMessage(consultation_id=ticket.id, sender_id=user.id, body=f"Lampiran: {file.filename or 'berkas'}",
                               attachment_file_key=key, attachment_filename=Path(file.filename or "berkas").name)
    db.add(item)
    db.commit()
    return {"id": item.id, "attachment_filename": item.attachment_filename}


@router.patch("/{ticket_id}/status")
def status(ticket_id: int, body: StatusUpdate, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    ticket = db.get(Consultation, ticket_id)
    if not ticket:
        raise HTTPException(404, "Tiket tidak ditemukan")
    if body.status not in ("Open", "Assigned", "In Progress", "Answered", "Closed"):
        raise HTTPException(422, "Status tidak valid")
    ticket.status = body.status
    db.commit()
    return out(ticket, db)
