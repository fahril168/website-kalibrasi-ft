from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.audit import audit
from ..core.database import get_db
from ..core.features import require_circulation_features
from ..core.security import require_role
from ..models import Loan, ReturnRecord, User
from ..services import loans as loan_service

router = APIRouter(
    prefix="/returns",
    tags=["returns"],
    dependencies=[Depends(require_circulation_features)],
)


class ReturnCreate(BaseModel):
    loan_id: int
    condition: str | None = None
    note: str | None = None


@router.post("")
def create_return(body: ReturnCreate, request: Request, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    loan = db.get(Loan, body.loan_id)
    if not loan:
        raise HTTPException(404, "Peminjaman tidak ditemukan")
    record = loan_service.return_loan(db, loan, user, body.condition, body.note)
    audit(db, user, "RETURN_LOAN", "loans", loan.id, {"fine_amount": str(record.fine_amount)}, request)
    db.commit()
    return {
        "id": record.id,
        "loan_id": record.loan_id,
        "returned_at": record.returned_at,
        "condition": record.condition,
        "fine_amount": float(record.fine_amount),
    }


@router.get("/history")
def return_history(db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    records = db.scalars(select(ReturnRecord).order_by(ReturnRecord.id.desc())).all()
    return {
        "items": [
            {
                "id": record.id,
                "loan_id": record.loan_id,
                "returned_at": record.returned_at,
                "condition": record.condition,
                "fine_amount": float(record.fine_amount),
            }
            for record in records
        ]
    }
