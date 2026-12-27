from datetime import datetime, timedelta
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..models import Loan, Notification, NotificationPreference


def makassar_now() -> datetime:
    return datetime.utcnow() + timedelta(hours=8)


def create_notification(db: Session, user_id: int, type: str, title: str, body: str | None = None,
                        link: str | None = None, dedupe_key: str | None = None) -> Notification | None:
    preference = db.scalar(select(NotificationPreference).where(NotificationPreference.user_id == user_id))
    if preference:
        enabled = {
            "loan": preference.loan_enabled,
            "clearance": preference.clearance_enabled,
            "consultation": preference.consultation_enabled,
            "due": preference.due_reminder_enabled,
        }
        prefix = type.split("_", 1)[0]
        if not enabled.get(prefix, True):
            return None
    if dedupe_key and db.scalar(select(Notification.id).where(Notification.dedupe_key == dedupe_key)):
        return None
    item = Notification(user_id=user_id, type=type, title=title, body=body, link=link, dedupe_key=dedupe_key)
    db.add(item)
    try:
        db.flush()
        return item
    except IntegrityError:
        db.expunge(item)
        return None


def run_due_reminders(db: Session) -> int:
    now = makassar_now()
    start = now + timedelta(days=3)
    loans = db.scalars(
        select(Loan).where(
            Loan.status.in_(["Borrowed", "Overdue"]),
            Loan.due_date.is_not(None),
            Loan.due_date <= start,
        )
    ).all()
    created = 0
    for loan in loans:
        days = max(0, (loan.due_date.date() - now.date()).days)
        key = f"due:{loan.id}:{loan.due_date.date().isoformat()}"
        item = create_notification(
            db,
            loan.user_id,
            "due_reminder",
            "Pengingat jatuh tempo peminjaman",
            f"Batas pengembalian dalam {days} hari." if days else "Peminjaman telah mendekati atau melewati jatuh tempo.",
            f"/peminjaman-saya/{loan.id}",
            key,
        )
        if item:
            created += 1
    db.commit()
    return created
