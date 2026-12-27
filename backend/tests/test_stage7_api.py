from datetime import timedelta

from sqlalchemy import select

from app.core.security import make_token
from app.models import Loan, Notification, Role, User
from app.services.notifications import makassar_now


PASSWORD = "stage7-test-123"


def auth(make_user, role, suffix):
    student_number = f"E1E1208{1 if suffix == 'owner' else 2 if suffix == 'other' else 3:02d}" if role == "mahasiswa" else None
    user = make_user(email=f"{role}-{suffix}@stage7.example.com", password=PASSWORD, role_name=role,
                     student_number=student_number)
    return {"Authorization": f"Bearer {make_token(user, 'access')}"}


def test_mahasiswa_lain_tidak_bisa_buka_tiket(circulation_client, db_session, make_user):
    owner_headers = auth(make_user, "mahasiswa", "owner")
    other_headers = auth(make_user, "mahasiswa", "other")
    created = circulation_client.post("/api/v1/consultations", headers=owner_headers, json={
        "category": "Informasi", "title": "Tiket Privat", "description": "Rahasia"
    })
    assert created.status_code == 200
    ticket_id = created.json()["id"]
    denied = circulation_client.get(f"/api/v1/consultations/{ticket_id}", headers=other_headers)
    assert denied.status_code == 403


def test_pengingat_dua_kali_tidak_gandakan(test_engine, db_session):
    student = db_session.scalar(select(User).where(User.email == "mahasiswa-stage7@example.com"))
    now = makassar_now()
    if student is None:
        role = db_session.scalar(select(Role).where(Role.name == "mahasiswa"))
        if role is None:
            role = Role(name="mahasiswa-reminder")
            db_session.add(role)
            db_session.flush()
        student = User(name="Reminder Student", email="mahasiswa-stage7@example.com", password_hash="x", role=role, is_active=True)
        db_session.add(student)
        db_session.flush()
    loan = Loan(user_id=student.id, status="Borrowed", requested_at=now, created_at=now, updated_at=now, due_date=now + timedelta(days=2))
    db_session.add(loan)
    db_session.flush()
    db_session.commit()

    from app.services.notifications import run_due_reminders
    first = run_due_reminders(db_session)
    second = run_due_reminders(db_session)
    count = db_session.scalar(select(__import__("sqlalchemy").func.count(Notification.id)).where(Notification.dedupe_key.like(f"due:{loan.id}:%")))
    assert first == 1
    assert second == 0
    assert count == 1
