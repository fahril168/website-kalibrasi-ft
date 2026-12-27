from datetime import date, datetime
from typing import Any
from fastapi import Request
from sqlalchemy.orm import Session
from ..models import AuditLog, User


def _json_safe(value: Any) -> Any:
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    if isinstance(value, dict):
        return {key: _json_safe(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [_json_safe(item) for item in value]
    return value

def audit(db: Session, actor: User, action: str, entity_type: str,
          entity_id: int | None = None, detail: dict[str, Any] | None = None,
          request: Request | None = None):
    """Mencatat aktivitas ke tabel audit_logs."""
    ip = None
    if request and request.client:
        ip = request.client.host
    log = AuditLog(actor_id=actor.id, action=action, entity_type=entity_type,
                   entity_id=entity_id, detail=_json_safe(detail), ip_address=ip)
    db.add(log)
    # Jangan db.commit() di sini agar mengikuti transaksi utama petugas/admin
