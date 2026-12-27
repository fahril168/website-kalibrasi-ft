from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.audit import audit
from ..core.database import get_db
from ..core.features import require_circulation_features
from ..core.security import current_user, require_role
from ..models import Book, Loan, LoanItem, ReturnRecord, User
from ..services import loans as loan_service
from ..services.notifications import create_notification

router = APIRouter(
    prefix="/loans",
    tags=["loans"],
    dependencies=[Depends(require_circulation_features)],
)


class LoanCreate(BaseModel):
    copy_ids: list[int] = Field(min_length=1)


def loan_out(db: Session, loan: Loan):
    items = db.scalars(select(LoanItem).where(LoanItem.loan_id == loan.id)).all()
    loan_service.refresh_overdue(db, loan)
    db.commit()
    borrower = db.get(User, loan.user_id)
    item_output = []
    for item in items:
        book = db.get(Book, item.book_id)
        item_output.append({
            "id": item.id,
            "book_id": item.book_id,
            "book_title": book.title if book else None,
            "copy_id": item.copy_id,
        })
    return {
        "id": loan.id,
        "user_id": loan.user_id,
        "user_name": borrower.name if borrower else None,
        "student_number": borrower.student_number if borrower else None,
        "status": loan.status,
        "requested_at": loan.requested_at,
        "approved_at": loan.approved_at,
        "borrowed_at": loan.borrowed_at,
        "due_date": loan.due_date,
        "returned_at": loan.returned_at,
        "cancelled_at": loan.cancelled_at,
        "renewal_count": loan.renewal_count,
        "fine_amount": float(loan.fine_amount) if loan.fine_amount is not None else None,
        "items": item_output,
    }


@router.post("")
def create(body: LoanCreate, db: Session = Depends(get_db), user: User = Depends(require_role("mahasiswa"))):
    loan = loan_service.create_loan(db, user, body.copy_ids)
    create_notification(db, user.id, "loan_received", "Pengajuan peminjaman diterima", f"Peminjaman #{loan.id}", f"/peminjaman-saya/{loan.id}", f"loan_received:{loan.id}")
    db.commit()
    return loan_out(db, loan)


@router.get("/my")
def my_loans(db: Session = Depends(get_db), user: User = Depends(current_user)):
    loans = db.scalars(select(Loan).where(Loan.user_id == user.id).order_by(Loan.id.desc())).all()
    return {"items": [loan_out(db, loan) for loan in loans]}


@router.get("")
def list_loans(db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    loans = db.scalars(select(Loan).order_by(Loan.id.desc())).all()
    return {"items": [loan_out(db, loan) for loan in loans]}


@router.get("/{loan_id}")
def detail(loan_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    loan = db.get(Loan, loan_id)
    if not loan:
        raise HTTPException(404, "Peminjaman tidak ditemukan")
    if user.role.name == "mahasiswa" and loan.user_id != user.id:
        raise HTTPException(403, "Anda tidak dapat melihat peminjaman ini")
    if user.role.name not in ("mahasiswa", "pustakawan", "admin"):
        raise HTTPException(403, "Anda tidak memiliki akses")
    return loan_out(db, loan)


@router.patch("/{loan_id}/approve")
def approve(loan_id: int, request: Request, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    loan = db.get(Loan, loan_id)
    if not loan:
        raise HTTPException(404, "Peminjaman tidak ditemukan")
    result = loan_service.approve(db, loan)
    create_notification(db, loan.user_id, "loan_approved", "Peminjaman disetujui", f"Peminjaman #{loan_id}", f"/peminjaman-saya/{loan_id}")
    audit(db, user, "APPROVE_LOAN", "loans", loan_id, {"status": result.status}, request)
    db.commit()
    return loan_out(db, result)


@router.patch("/{loan_id}/reject")
def reject(loan_id: int, request: Request, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    loan = db.get(Loan, loan_id)
    if not loan:
        raise HTTPException(404, "Peminjaman tidak ditemukan")
    result = loan_service.reject(db, loan)
    create_notification(db, loan.user_id, "loan_rejected", "Peminjaman ditolak", f"Peminjaman #{loan_id}", f"/peminjaman-saya/{loan_id}")
    audit(db, user, "REJECT_LOAN", "loans", loan_id, {"status": result.status}, request)
    db.commit()
    return loan_out(db, result)


@router.patch("/{loan_id}/ready")
def ready(loan_id: int, request: Request, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    loan = db.get(Loan, loan_id)
    if not loan:
        raise HTTPException(404, "Peminjaman tidak ditemukan")
    result = loan_service.ready(db, loan)
    audit(db, user, "READY_LOAN", "loans", loan_id, {"status": result.status}, request)
    db.commit()
    return loan_out(db, result)


@router.patch("/{loan_id}/pickup")
def pickup(loan_id: int, request: Request, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    loan = db.get(Loan, loan_id)
    if not loan:
        raise HTTPException(404, "Peminjaman tidak ditemukan")
    result = loan_service.pickup(db, loan)
    audit(db, user, "PICKUP_LOAN", "loans", loan_id, {"status": result.status}, request)
    db.commit()
    return loan_out(db, result)


@router.patch("/{loan_id}/renew")
def renew(loan_id: int, request: Request, db: Session = Depends(get_db), user: User = Depends(current_user)):
    loan = db.get(Loan, loan_id)
    if not loan:
        raise HTTPException(404, "Peminjaman tidak ditemukan")
    if loan.user_id != user.id and user.role.name not in ("pustakawan", "admin"):
        raise HTTPException(403, "Anda tidak dapat memperpanjang peminjaman ini")
    result = loan_service.renew(db, loan)
    audit(db, user, "RENEW_LOAN", "loans", loan_id, {"due_date": str(result.due_date)}, request)
    db.commit()
    return loan_out(db, result)


@router.patch("/{loan_id}/cancel")
def cancel(loan_id: int, request: Request, db: Session = Depends(get_db), user: User = Depends(current_user)):
    loan = db.get(Loan, loan_id)
    if not loan:
        raise HTTPException(404, "Peminjaman tidak ditemukan")
    if loan.user_id != user.id and user.role.name not in ("pustakawan", "admin"):
        raise HTTPException(403, "Anda tidak dapat membatalkan peminjaman ini")
    result = loan_service.cancel(db, loan)
    audit(db, user, "CANCEL_LOAN", "loans", loan_id, {"status": result.status}, request)
    db.commit()
    return loan_out(db, result)


