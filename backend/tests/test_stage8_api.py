from app.core.security import make_token
from app.models import Permission, Role, User
from sqlalchemy import select


PASSWORD = "stage8-test-123"


def headers(make_user, role_name="admin", suffix="stage8"):
    user = make_user(email=f"{role_name}-{suffix}@stage8.example.com", password=PASSWORD, role_name=role_name)
    return {"Authorization": f"Bearer {make_token(user, 'access')}"}, user


def test_permission_revoke_langsung_memblokir_api(client, db_session, make_user):
    admin_headers, admin = headers(make_user)
    role = db_session.get(Role, admin.role_id)
    permission = db_session.scalar(select(Permission).where(Permission.code == "users.manage"))
    if permission not in role.permissions:
        role.permissions.append(permission)
        db_session.commit()

    allowed = client.get("/api/v1/admin/users", headers=admin_headers)
    assert allowed.status_code == 200

    role.permissions = [p for p in role.permissions if p.code != "users.manage"]
    db_session.commit()
    blocked = client.get("/api/v1/admin/users", headers=admin_headers)
    assert blocked.status_code == 403


def test_admin_terakhir_tidak_bisa_dinonaktifkan(client, db_session, make_user):
    admin_headers, admin = headers(make_user, "admin", "last")
    role = db_session.get(Role, admin.role_id)
    permission = db_session.scalar(select(Permission).where(Permission.code == "users.manage"))
    if permission and permission not in role.permissions:
        role.permissions.append(permission)
        db_session.commit()

    response = client.patch(
        f"/api/v1/admin/users/{admin.id}",
        headers=admin_headers,
        json={"is_active": False},
    )
    assert response.status_code == 409
