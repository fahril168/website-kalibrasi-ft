from datetime import datetime, timedelta
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.audit import audit
from ..models import BookCopy, Loan, LoanItem, ReturnRecord, Setting, User


def makassar_now() -> datetime:
    return datetime.utcnow() + timedelta(hours=8)


def setting(db: Session, key: str, default: str) -> str:
    row = db.scalar(select(Setting).where(Setting.key == key))
    return row.value if row and row.value is not None else default


def refresh_overdue(db: Session, loan: Loan) -> Loan:
    if (
        loan.status == "Borrowed"
        and loan.due_date
        and makassar_now() > loan.due_date
    ):
        loan.status = "Overdue"
    return loan


def create_loan(db: Session, user: User, copy_ids: list[int]) -> Loan:
    if not copy_ids:
        raise HTTPException(422, "Pilih minimal satu eksemplar")
    if len(set(copy_ids)) != len(copy_ids):
        raise HTTPException(422, "Eksemplar tidak boleh duplikat")
    limit = int(setting(db, "loan_limit_count", "3"))
    if len(copy_ids) > limit:
        raise HTTPException(400, f"Maksimal {limit} buku dapat dipinjam")

    active_count = db.scalar(
        select(__import__("sqlalchemy").func.count(Loan.id)).where(
            Loan.user_id == user.id,
            Loan.status.in_(["Pending", "Approved", "Ready for Pickup", "Borrowed", "Overdue"]),
        )
    ) or 0
    if active_count >= limit:
        raise HTTPException(409, "Jumlah peminjaman aktif telah mencapai batas")

    copies = db.scalars(
        select(BookCopy).where(BookCopy.id.in_(copy_ids)).with_for_update()
    ).all()
    if len(copies) != len(copy_ids):
        raise HTTPException(404, "Eksemplar tidak ditemukan")
    unavailable = [copy.id for copy in copies if copy.availability_status != "available"]
    if unavailable:
        raise HTTPException(409, "Eksemplar tidak tersedia")

    loan = Loan(user_id=user.id, status="Pending", requested_at=makassar_now())
    db.add(loan)
    db.flush()
    for copy in copies:
        db.add(LoanItem(loan_id=loan.id, book_id=copy.book_id, copy_id=copy.id))
    db.commit()
    db.refresh(loan)
    return loan


def approve(db: Session, loan: Loan) -> Loan:
    loan = db.execute(
        select(Loan).where(Loan.id == loan.id).with_for_update()
    ).scalar_one()
    if loan.status != "Pending":
        raise HTTPException(409, "Transisi status tidak sah")
    items = db.scalars(
        select(LoanItem).where(LoanItem.loan_id == loan.id)
    ).all()
    copies = db.scalars(
        select(BookCopy).where(BookCopy.id.in_([item.copy_id for item in items])).with_for_update()
    ).all()
    if any(copy.availability_status != "available" for copy in copies):
        raise HTTPException(409, "Eksemplar sudah dikunci oleh peminjaman lain")
    for copy in copies:
        copy.availability_status = "reserved"
    loan.status = "Approved"
    loan.approved_at = makassar_now()
    db.commit()
    db.refresh(loan)
    return loan


def reject(db: Session, loan: Loan) -> Loan:
    loan = db.get(Loan, loan.id)
    if loan.status != "Pending":
        raise HTTPException(409, "Transisi status tidak sah")
    loan.status = "Rejected"
    db.commit()
    return loan


def ready(db: Session, loan: Loan) -> Loan:
    loan = db.get(Loan, loan.id)
    if loan.status != "Approved":
        raise HTTPException(409, "Transisi status tidak sah")
    loan.status = "Ready for Pickup"
    db.commit()
    return loan


def pickup(db: Session, loan: Loan) -> Loan:
    loan = db.execute(
        select(Loan).where(Loan.id == loan.id).with_for_update()
    ).scalar_one()
    if loan.status != "Ready for Pickup":
        raise HTTPException(409, "Transisi status tidak sah")
    items = db.scalars(select(LoanItem).where(LoanItem.loan_id == loan.id)).all()
    copies = db.scalars(
        select(BookCopy).where(BookCopy.id.in_([item.copy_id for item in items])).with_for_update()
    ).all()
    now = makassar_now()
    duration = int(setting(db, "loan_limit_days", "14"))
    loan.status = "Borrowed"
    loan.borrowed_at = now
    loan.due_date = now + timedelta(days=duration)
    for copy in copies:
        copy.availability_status = "borrowed"
    db.commit()
    return loan


def cancel(db: Session, loan: Loan) -> Loan:
    loan = db.execute(
        select(Loan).where(Loan.id == loan.id).with_for_update()
    ).scalar_one()
    if loan.status not in ("Pending", "Approved", "Ready for Pickup"):
        raise HTTPException(409, "Peminjaman tidak dapat dibatalkan pada status ini")
    if loan.status != "Pending":
        items = db.scalars(select(LoanItem).where(LoanItem.loan_id == loan.id)).all()
        copies = db.scalars(
            select(BookCopy).where(BookCopy.id.in_([item.copy_id for item in items])).with_for_update()
        ).all()
        for copy in copies:
            copy.availability_status = "available"
    loan.status = "Cancelled"
    loan.cancelled_at = makassar_now()
    db.commit()
    return loan


def renew(db: Session, loan: Loan) -> Loan:
    loan = db.execute(
        select(Loan).where(Loan.id == loan.id).with_for_update()
    ).scalar_one()
    refresh_overdue(db, loan)
    if loan.status != "Borrowed":
        raise HTTPException(409, "Perpanjangan hanya untuk peminjaman aktif")
    limit = int(setting(db, "renewal_limit", "1"))
    if loan.renewal_count >= limit:
        raise HTTPException(409, "Perpanjangan sudah mencapai batas")
    if not loan.due_date or makassar_now() > loan.due_date:
        raise HTTPException(409, "Peminjaman terlambat tidak dapat diperpanjang")
    loan.due_date = loan.due_date + timedelta(days=int(setting(db, "renewal_extension_days", "7")))
    loan.renewal_count += 1
    db.commit()
    return loan


def return_loan(db: Session, loan: Loan, staff: User, condition: str | None, note: str | None) -> ReturnRecord:
    loan = db.execute(
        select(Loan).where(Loan.id == loan.id).with_for_update()
    ).scalar_one()
    refresh_overdue(db, loan)
    if loan.status not in ("Borrowed", "Overdue"):
        raise HTTPException(409, "Transisi status tidak sah")
    now = makassar_now()
    overdue_days = 0
    if loan.due_date and now > loan.due_date:
        overdue_days = (now.date() - loan.due_date.date()).days
    fine_per_day = Decimal(setting(db, "fine_per_day", "0"))
    fine = max(Decimal(overdue_days), Decimal(0)) * fine_per_day

    items = db.scalars(select(LoanItem).where(LoanItem.loan_id == loan.id)).all()
    copies = db.scalars(
        select(BookCopy).where(BookCopy.id.in_([item.copy_id for item in items])).with_for_update()
    ).all()
    for copy in copies:
        copy.availability_status = "available"
    loan.status = "Returned"
    loan.returned_at = now
    loan.fine_amount = fine
    record = ReturnRecord(
        loan_id=loan.id,
        processed_by=staff.id,
        returned_at=now,
        condition=condition,
        fine_amount=fine,
        note=note,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record
