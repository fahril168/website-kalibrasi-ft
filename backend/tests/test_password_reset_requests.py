from uuid import uuid4

from sqlalchemy import func, select

from app.core.security import verify
from app.models import AuditLog, PasswordResetRequest, User


def _headers(client, email: str, password: str) -> dict[str, str]:
    response = client.post(
        "/api/v1/auth/login",
        json={"identifier": email, "password": password},
    )
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_forgot_password_submits_generic_deduplicated_request(
    client, db_session, make_user
):
    suffix = uuid4().hex
    user = make_user(
        email=f"pemohon-{suffix}@example.com",
        password="sandi-lama-123",
        student_number=f"NIM-{suffix[:8]}",
    )

    by_email = client.post(
        "/api/v1/auth/forgot-password",
        json={"identifier": user.email},
    )
    by_student_number = client.post(
        "/api/v1/auth/forgot-password",
        json={"identifier": user.student_number},
    )
    unknown = client.post(
        "/api/v1/auth/forgot-password",
        json={"identifier": f"tidak-ada-{suffix}@example.com"},
    )

    assert by_email.status_code == by_student_number.status_code == unknown.status_code == 202
    assert by_email.json() == by_student_number.json() == unknown.json()
    assert db_session.scalar(
        select(func.count(PasswordResetRequest.id)).where(
            PasswordResetRequest.user_id == user.id,
            PasswordResetRequest.status == "pending",
        )
    ) == 1


def test_only_admin_can_approve_and_approval_revokes_sessions(
    client, db_session, make_user
):
    suffix = uuid4().hex
    user = make_user(
        email=f"pemohon-{suffix}@example.com",
        password="sandi-lama-123",
        role_name="mahasiswa",
    )
    old_headers = _headers(client, user.email, "sandi-lama-123")
    client.post(
        "/api/v1/auth/forgot-password",
        json={"identifier": user.email},
    )
    student = make_user(
        email=f"mahasiswa-{suffix}@example.com",
        password="sandi-lama-123",
        role_name="mahasiswa",
    )
    student_headers = _headers(client, student.email, "sandi-lama-123")
    admin = make_user(
        email=f"admin-{suffix}@example.com",
        password="sandi-lama-123",
        role_name="admin",
    )
    admin_headers = _headers(client, admin.email, "sandi-lama-123")

    assert client.get("/api/v1/admin/password-reset-requests").status_code == 401
    assert client.get(
        "/api/v1/admin/password-reset-requests", headers=student_headers
    ).status_code == 403
    queue = client.get(
        "/api/v1/admin/password-reset-requests", headers=admin_headers
    )
    assert queue.status_code == 200
    reset_request = next(item for item in queue.json()["items"] if item["user_id"] == user.id)

    approved = client.post(
        f"/api/v1/admin/password-reset-requests/{reset_request['id']}/approve",
        headers=admin_headers,
    )
    assert approved.status_code == 200
    assert client.get("/api/v1/auth/me", headers=old_headers).status_code == 401
    assert client.post(
        "/api/v1/auth/login",
        json={"identifier": user.email, "password": "password"},
    ).status_code == 200
    assert client.post(
        f"/api/v1/admin/password-reset-requests/{reset_request['id']}/approve",
        headers=admin_headers,
    ).status_code == 409

    db_session.expire_all()
    stored_user = db_session.get(User, user.id)
    assert stored_user.token_version == 1
    assert verify("password", stored_user.password_hash)
    assert db_session.scalar(
        select(func.count(AuditLog.id)).where(
            AuditLog.entity_type == "password_reset_requests",
            AuditLog.entity_id == reset_request["id"],
            AuditLog.action == "APPROVE_PASSWORD_RESET",
        )
    ) == 1


def test_admin_can_reject_without_changing_user_password(client, make_user):
    suffix = uuid4().hex
    user = make_user(
        email=f"pemohon-{suffix}@example.com",
        password="sandi-lama-123",
    )
    client.post(
        "/api/v1/auth/forgot-password",
        json={"identifier": user.email},
    )
    admin = make_user(
        email=f"admin-{suffix}@example.com",
        password="sandi-admin-123",
        role_name="admin",
    )
    admin_headers = _headers(client, admin.email, "sandi-admin-123")
    queue = client.get(
        "/api/v1/admin/password-reset-requests", headers=admin_headers
    )
    reset_request = next(item for item in queue.json()["items"] if item["user_id"] == user.id)

    rejected = client.post(
        f"/api/v1/admin/password-reset-requests/{reset_request['id']}/reject",
        headers=admin_headers,
    )
    assert rejected.status_code == 200
    assert client.post(
        "/api/v1/auth/login",
        json={"identifier": user.email, "password": "sandi-lama-123"},
    ).status_code == 200
    assert client.post(
        "/api/v1/auth/login",
        json={"identifier": user.email, "password": "password"},
    ).status_code == 401
