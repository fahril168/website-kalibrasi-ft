from datetime import datetime

from app.core.security import make_token
from app.models import SatisfactionRating


PASSWORD = "stage9-test-123"


def staff_headers(make_user):
    user = make_user(email="pustakawan-stage9@stage9.example.com", password=PASSWORD, role_name="pustakawan")
    return {"Authorization": f"Bearer {make_token(user, 'access')}"}


def test_dashboard_data_empty_and_seed_counts(client, db_session, make_user):
    headers = staff_headers(make_user)
    summary = client.get("/api/v1/dashboard/summary", headers=headers)
    assert summary.status_code == 200
    data = summary.json()
    assert data["books"] >= 0
    assert data["available_copies"] >= 0
    assert data["loans"] >= 0
    assert data["clearances"] >= 0

    loans = client.get("/api/v1/dashboard/loans", headers=headers)
    collections = client.get("/api/v1/dashboard/collections", headers=headers)
    digital = client.get("/api/v1/dashboard/digital", headers=headers)
    clearances = client.get("/api/v1/dashboard/clearances", headers=headers)
    popular = client.get("/api/v1/dashboard/popular-searches", headers=headers)
    assert loans.status_code == 410
    assert collections.status_code == 200
    assert "totals" in collections.json()
    assert digital.status_code == 200
    assert "metrics" in digital.json()
    assert clearances.status_code == 200
    assert "by_program" in clearances.json()
    assert popular.status_code == 200


def test_sirkulasi_dan_konsultasi_nonaktif_di_semua_endpoint(client):
    for method, path in (
        ("get", "/api/v1/loans/my"),
        ("get", "/api/v1/returns/history"),
        ("get", "/api/v1/consultations/my"),
        ("get", "/api/v1/dashboard/loans"),
        ("post", "/api/v1/notifications/reminders/due/run"),
    ):
        response = getattr(client, method)(path)
        assert response.status_code == 410
        assert response.json()["detail"] == "Fitur peminjaman dan konsultasi masih dalam tahap pengembangan"


def test_satisfaction_analytics_is_limited_to_admin_and_leadership(client, db_session, make_user):
    assert client.get("/api/v1/dashboard/satisfaction").status_code == 401

    student = make_user(
        email="student-dashboard-satisfaction@example.com",
        password=PASSWORD,
        role_name="mahasiswa",
    )
    student_headers = {"Authorization": f"Bearer {make_token(student, 'access')}"}
    assert client.get("/api/v1/dashboard/satisfaction", headers=student_headers).status_code == 403

    leader = make_user(
        email="leader-dashboard-satisfaction@example.com",
        password=PASSWORD,
        role_name="pimpinan",
    )
    leader_headers = {"Authorization": f"Bearer {make_token(leader, 'access')}"}
    db_session.add(SatisfactionRating(
        user_id=student.id,
        rating=5,
        comment="Layanan berjalan baik",
        source_type="clearance",
        source_id=1,
    ))
    db_session.commit()

    response = client.get("/api/v1/dashboard/satisfaction", headers=leader_headers)
    assert response.status_code == 200
    assert response.json()["respondents"] == 1
    assert response.json()["average"] == 5.0
    assert response.json()["recent_feedback"][0]["comment"] == "Layanan berjalan baik"


def test_visitor_input_and_export(client, db_session, make_user):
    headers = staff_headers(make_user)
    saved = client.post("/api/v1/dashboard/visitors", headers=headers, json={"date": "2026-12-26", "count": 42})
    assert saved.status_code == 200
    assert saved.json()["count"] == 42

    xlsx = client.get("/api/v1/dashboard/export?format=xlsx", headers=headers)
    pdf = client.get("/api/v1/dashboard/export?format=pdf", headers=headers)
    assert xlsx.status_code == 200
    assert xlsx.headers["content-type"].startswith("application/vnd.openxmlformats")
    assert pdf.status_code == 200
    assert pdf.headers["content-type"].startswith("application/pdf")
