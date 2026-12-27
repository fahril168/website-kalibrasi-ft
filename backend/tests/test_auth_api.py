from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import jwt
import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import require_role
from app.models import User

PASSWORD = "rahasia123"


def auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_login_dengan_email(client, make_user) -> None:
    user = make_user(
        email="mhs@example.com",
        password=PASSWORD,
        name="Mahasiswa",
        student_number="E1E100001",
    )

    response = client.post(
        "/api/v1/auth/login",
        json={"identifier": "mhs@example.com", "password": PASSWORD},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["access_token"]
    assert body["refresh_token"]
    assert body["user"] == {
        "id": user.id,
        "name": "Mahasiswa",
        "email": "mhs@example.com",
        "student_number": "E1E100001",
        "phone": None,
        "address": None,
        "role": "mahasiswa",
    }


def test_login_dengan_nim(client, make_user) -> None:
    user = make_user(
        email="mhs@example.com", password=PASSWORD, student_number="E1E100001"
    )

    response = client.post(
        "/api/v1/auth/login",
        json={"identifier": "E1E100001", "password": PASSWORD},
    )

    assert response.status_code == 200
    assert response.json()["user"]["id"] == user.id


@pytest.mark.parametrize(
    ("identifier", "password"),
    [
        ("mhs@example.com", "password-salah"),
        ("tidak-ada@example.com", PASSWORD),
        ("E1E999999", PASSWORD),
    ],
)
def test_login_gagal_ditolak_401(client, make_user, identifier, password) -> None:
    make_user(email="mhs@example.com", password=PASSWORD, student_number="E1E100001")

    response = client.post(
        "/api/v1/auth/login", json={"identifier": identifier, "password": password}
    )

    assert response.status_code == 401


def test_login_user_nonaktif_ditolak(client, make_user) -> None:
    make_user(email="nonaktif@example.com", password=PASSWORD, is_active=False)

    response = client.post(
        "/api/v1/auth/login",
        json={"identifier": "nonaktif@example.com", "password": PASSWORD},
    )

    assert response.status_code == 401


def test_me_dengan_access_token_dan_tanpa_token(client, make_user) -> None:
    make_user(email="mhs@example.com", password=PASSWORD)
    tokens = client.post(
        "/api/v1/auth/login",
        json={"identifier": "mhs@example.com", "password": PASSWORD},
    ).json()

    assert client.get("/api/v1/auth/me").status_code == 401
    response = client.get("/api/v1/auth/me", headers=auth_header(tokens["access_token"]))
    assert response.status_code == 200
    assert response.json()["email"] == "mhs@example.com"


def test_lupa_password_mengembalikan_tanggapan_netral(client) -> None:
    response = client.post(
        "/api/v1/auth/forgot-password",
        json={"identifier": "mhs@example.com"},
    )

    assert response.status_code == 202
    assert "Jika akun cocok dan aktif" in response.json()["message"]


def test_profil_menyimpan_phone_dan_address(client, db_session, make_user) -> None:
    user = make_user(email="mhs@example.com", password=PASSWORD)
    tokens = client.post(
        "/api/v1/auth/login",
        json={"identifier": "mhs@example.com", "password": PASSWORD},
    ).json()
    headers = auth_header(tokens["access_token"])

    response = client.put(
        "/api/v1/auth/profile",
        headers=headers,
        json={
            "name": "Raka Pratama Wijaya",
            "phone": "0812-4567-8910",
            "address": "Jl. HEA Mokodompit No. 42, Kendari",
        },
    )

    assert response.status_code == 200
    assert response.json() == {
        "id": user.id,
        "name": "Raka Pratama Wijaya",
        "email": "mhs@example.com",
        "student_number": None,
        "phone": "0812-4567-8910",
        "address": "Jl. HEA Mokodompit No. 42, Kendari",
        "role": "mahasiswa",
    }
    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["phone"] == "0812-4567-8910"
    db_session.expire_all()
    assert db_session.get(User, user.id).address == "Jl. HEA Mokodompit No. 42, Kendari"


def test_refresh_mengembalikan_token_baru(client, make_user) -> None:
    make_user(email="mhs@example.com", password=PASSWORD)
    tokens = client.post(
        "/api/v1/auth/login",
        json={"identifier": "mhs@example.com", "password": PASSWORD},
    ).json()

    response = client.post(
        "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    )

    assert response.status_code == 200
    body = response.json()
    assert body["access_token"]
    assert body["refresh_token"]
    assert body["user"]["email"] == "mhs@example.com"
    me = client.get("/api/v1/auth/me", headers=auth_header(body["access_token"]))
    assert me.status_code == 200


def test_refresh_menolak_token_salah_jenis_atau_tidak_valid(client, make_user) -> None:
    make_user(email="mhs@example.com", password=PASSWORD)
    tokens = client.post(
        "/api/v1/auth/login",
        json={"identifier": "mhs@example.com", "password": PASSWORD},
    ).json()

    assert (
        client.post(
            "/api/v1/auth/refresh", json={"refresh_token": tokens["access_token"]}
        ).status_code
        == 401
    )
    assert (
        client.post("/api/v1/auth/refresh", json={"refresh_token": "bukan-jwt"}).status_code
        == 401
    )
    assert (
        client.get(
            "/api/v1/auth/me", headers=auth_header(tokens["refresh_token"])
        ).status_code
        == 401
    )


def test_logout_mencabut_semua_token(client, db_session, make_user) -> None:
    user = make_user(email="mhs@example.com", password=PASSWORD)
    tokens = client.post(
        "/api/v1/auth/login",
        json={"identifier": "mhs@example.com", "password": PASSWORD},
    ).json()

    response = client.post(
        "/api/v1/auth/logout", headers=auth_header(tokens["access_token"])
    )

    assert response.status_code == 204
    assert (
        client.get(
            "/api/v1/auth/me", headers=auth_header(tokens["access_token"])
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
        ).status_code
        == 401
    )
    db_session.expire_all()
    assert db_session.get(User, user.id).token_version == 1

    relogin = client.post(
        "/api/v1/auth/login",
        json={"identifier": "mhs@example.com", "password": PASSWORD},
    )
    assert relogin.status_code == 200
    assert (
        client.get(
            "/api/v1/auth/me", headers=auth_header(relogin.json()["access_token"])
        ).status_code
        == 200
    )


def test_batas_percobaan_login(client, monkeypatch, make_user, db_session) -> None:
    make_user(email="mhs@example.com", password=PASSWORD)
    payload = {"identifier": "mhs@example.com", "password": "salah-terus"}

    for _ in range(5):
        response = client.post("/api/v1/auth/login", json=payload)
        assert response.status_code == 401

    blocked = client.post(
        "/api/v1/auth/login",
        json={"identifier": "mhs@example.com", "password": PASSWORD},
    )
    assert blocked.status_code == 429
    assert "Terlalu banyak percobaan" in blocked.json()["detail"]

    from app.routers import auth

    from app.models import LoginAttempt
    db_session.query(LoginAttempt).update({LoginAttempt.attempted_at: datetime.utcnow() - timedelta(seconds=301)})
    db_session.commit()
    after_window = client.post(
        "/api/v1/auth/login",
        json={"identifier": "mhs@example.com", "password": PASSWORD},
    )
    assert after_window.status_code == 200


def test_ganti_password(client, db_session, make_user) -> None:
    make_user(email="mhs@example.com", password=PASSWORD)
    payload = {"identifier": "mhs@example.com", "password": PASSWORD}
    tokens = client.post("/api/v1/auth/login", json=payload).json()
    user_id = tokens["user"]["id"]

    wrong = client.put(
        "/api/v1/auth/password",
        headers=auth_header(tokens["access_token"]),
        json={"old_password": "bukan-password", "new_password": "baru12345"},
    )
    assert wrong.status_code == 400

    changed = client.put(
        "/api/v1/auth/password",
        headers=auth_header(tokens["access_token"]),
        json={"old_password": PASSWORD, "new_password": "baru12345"},
    )
    assert changed.status_code == 200
    new_tokens = changed.json()
    assert new_tokens["access_token"]
    assert new_tokens["refresh_token"]

    assert (
        client.get(
            "/api/v1/auth/me", headers=auth_header(tokens["access_token"])
        ).status_code
        == 401
    )
    assert (
        client.get(
            "/api/v1/auth/me", headers=auth_header(new_tokens["access_token"])
        ).status_code
        == 200
    )
    assert client.post("/api/v1/auth/login", json=payload).status_code == 401
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"identifier": "mhs@example.com", "password": "baru12345"},
        ).status_code
        == 200
    )
    db_session.expire_all()
    assert db_session.get(User, user_id).token_version == 1


def test_ganti_password_baru_terlalu_pendek_ditolak_422(client, make_user) -> None:
    make_user(email="mhs@example.com", password=PASSWORD)
    tokens = client.post(
        "/api/v1/auth/login",
        json={"identifier": "mhs@example.com", "password": PASSWORD},
    ).json()

    response = client.put(
        "/api/v1/auth/password",
        headers=auth_header(tokens["access_token"]),
        json={"old_password": PASSWORD, "new_password": "pendek"},
    )

    assert response.status_code == 422


@pytest.fixture
def role_client(db_session):
    app = FastAPI()

    @app.get("/khusus")
    def khusus(user: User = Depends(require_role("admin", "pustakawan"))):
        return {"role": user.role.name}

    def override_get_db():
        with Session(db_session.connection()) as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client


def login_tokens(client, make_user, email: str, role_name: str) -> str:
    make_user(email=email, password=PASSWORD, role_name=role_name)
    response = client.post(
        "/api/v1/auth/login", json={"identifier": email, "password": PASSWORD}
    )
    assert response.status_code == 200
    return response.json()["access_token"]


@pytest.mark.parametrize("role_name", ["admin", "pustakawan"])
def test_require_role_mengizinkan_role_terdaftar(
    client, role_client, make_user, role_name
) -> None:
    token = login_tokens(client, make_user, f"{role_name}@example.com", role_name)

    response = role_client.get("/khusus", headers=auth_header(token))

    assert response.status_code == 200
    assert response.json() == {"role": role_name}


def test_require_role_menolak_role_lain_403(client, role_client, make_user) -> None:
    token = login_tokens(client, make_user, "mhs@example.com", "mahasiswa")

    response = role_client.get("/khusus", headers=auth_header(token))

    assert response.status_code == 403


def test_require_role_tanpa_token_401(role_client) -> None:
    assert role_client.get("/khusus").status_code == 401


def test_require_role_token_kedaluwarsa_ditolak_401(
    client, role_client, make_user
) -> None:
    user = make_user(email="admin@example.com", password=PASSWORD, role_name="admin")
    expired = jwt.encode(
        {
            "sub": str(user.id),
            "type": "access",
            "ver": user.token_version,
            "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
        },
        settings.secret_key,
        "HS256",
    )

    response = role_client.get("/khusus", headers=auth_header(expired))

    assert response.status_code == 401
