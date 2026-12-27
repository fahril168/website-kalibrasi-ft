from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
import uuid

import pytest
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import make_token
from app.models import Book, BookCopy, Loan, LoanItem, Role, User
from app.services.loans import makassar_now


PASSWORD = "tahap5-test-123"


def auth_header(make_user, role_name: str, suffix: str):
    user = make_user(
        email=f"{role_name}-{suffix}@loans-test.example.com",
        password=PASSWORD,
        role_name=role_name,
        student_number="E1E120555" if role_name == "mahasiswa" else None,
    )
    return {"Authorization": f"Bearer {make_token(user, 'access')}"}


def test_transisi_tidak_sah_dan_keterlambatan(circulation_client, db_session, make_user):
    student_headers = auth_header(make_user, "mahasiswa", "transitions")
    staff_headers = auth_header(make_user, "pustakawan", "transitions")
    book = Book(title="Buku Tahap 5")
    db_session.add(book)
    db_session.flush()
    copy = BookCopy(book_id=book.id, accession_number="TEST-LOAN-001", availability_status="available")
    db_session.add(copy)
    db_session.commit()

    created = circulation_client.post("/api/v1/loans", headers=student_headers, json={"copy_ids": [copy.id]})
    assert created.status_code == 200
    loan_id = created.json()["id"]

    invalid = circulation_client.patch(f"/api/v1/loans/{loan_id}/pickup", headers=staff_headers)
    assert invalid.status_code == 409

    approved = circulation_client.patch(f"/api/v1/loans/{loan_id}/approve", headers=staff_headers)
    assert approved.status_code == 200
    ready = circulation_client.patch(f"/api/v1/loans/{loan_id}/ready", headers=staff_headers)
    assert ready.status_code == 200
    picked = circulation_client.patch(f"/api/v1/loans/{loan_id}/pickup", headers=staff_headers)
    assert picked.status_code == 200

    loan = db_session.get(Loan, loan_id)
    loan.borrowed_at = makassar_now() - timedelta(days=20)
    loan.due_date = makassar_now() - timedelta(days=1)
    db_session.commit()
    overdue = circulation_client.get(f"/api/v1/loans/{loan_id}", headers=student_headers)
    assert overdue.status_code == 200
    assert overdue.json()["status"] == "Overdue"
    renew = circulation_client.patch(f"/api/v1/loans/{loan_id}/renew", headers=student_headers)
    assert renew.status_code == 409


def test_dua_persetujuan_bersamaan_hanya_satu_berhasil(test_engine):
    suffix = uuid.uuid4().hex
    book = Book(title="Buku Konkuren")
    with Session(test_engine) as db:
        role = db.scalar(select(Role).where(Role.name == "mahasiswa"))
        if role is None:
            role = Role(name=f"c{suffix[:8]}")
            db.add(role)
            db.flush()
        user = User(name="Concurrent", email=f"concurrent-{suffix}@example.com", password_hash="x", role=role, is_active=True)
        db.add_all([user, book])
        db.flush()
        copy = BookCopy(book_id=book.id, accession_number=f"TEST-CONCURRENT-{suffix}", availability_status="available")
        db.add(copy)
        db.flush()
        loan = Loan(user_id=user.id, status="Pending")
        db.add(loan)
        db.flush()
        db.add(LoanItem(loan_id=loan.id, book_id=book.id, copy_id=copy.id))
        loan_id = loan.id
        db.commit()

    def approve():
        from app.services.loans import approve

        with Session(test_engine) as db:
            loan = db.get(Loan, loan_id)
            try:
                approve(db, loan)
                return "success"
            except HTTPException:
                db.rollback()
                return "conflict"

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: approve(), range(2)))

    assert results.count("success") == 1
    assert results.count("conflict") == 1
