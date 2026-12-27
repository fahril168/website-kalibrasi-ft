from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.database import get_db
from ..core.features import require_circulation_features
from ..core.security import current_user
from ..models import Notification, NotificationPreference, User
from ..services.notifications import run_due_reminders

router = APIRouter(prefix="/notifications", tags=["notifications"])


class PreferenceUpdate(BaseModel):
    due_reminder_enabled: bool
    consultation_enabled: bool
    loan_enabled: bool
    clearance_enabled: bool


@router.get("")
def list_notifications(db: Session = Depends(get_db), user: User = Depends(current_user)):
    items = db.scalars(select(Notification).where(Notification.user_id == user.id).order_by(Notification.created_at.desc())).all()
    return {"items": [{"id": n.id, "type": n.type, "title": n.title, "body": n.body, "link": n.link, "is_read": n.is_read, "created_at": n.created_at} for n in items]}


@router.patch("/{notification_id}/read")
def read(notification_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    item = db.get(Notification, notification_id)
    if item and item.user_id == user.id:
        item.is_read = True
        db.commit()
    return {"ok": True}


@router.patch("/read-all")
def read_all(db: Session = Depends(get_db), user: User = Depends(current_user)):
    db.query(Notification).filter(Notification.user_id == user.id, Notification.is_read.is_(False)).update({Notification.is_read: True})
    db.commit()
    return {"ok": True}


@router.get("/preferences")
def preferences(db: Session = Depends(get_db), user: User = Depends(current_user)):
    pref = db.scalar(select(NotificationPreference).where(NotificationPreference.user_id == user.id))
    if not pref:
        return {"due_reminder_enabled": True, "consultation_enabled": True, "loan_enabled": True, "clearance_enabled": True}
    return {k: getattr(pref, k) for k in ("due_reminder_enabled", "consultation_enabled", "loan_enabled", "clearance_enabled")}


@router.put("/preferences")
def update_preferences(body: PreferenceUpdate, db: Session = Depends(get_db), user: User = Depends(current_user)):
    pref = db.scalar(select(NotificationPreference).where(NotificationPreference.user_id == user.id))
    if not pref:
        pref = NotificationPreference(user_id=user.id)
        db.add(pref)
    for key, value in body.model_dump().items():
        setattr(pref, key, value)
    db.commit()
    return body.model_dump()


@router.post(
    "/reminders/due/run",
    dependencies=[Depends(require_circulation_features)],
)
def run_reminders(db: Session = Depends(get_db), user: User = Depends(current_user)):
    if user.role.name not in ("pustakawan", "admin"):
        from fastapi import HTTPException
        raise HTTPException(403, "Anda tidak memiliki akses")
    return {"created": run_due_reminders(db)}
