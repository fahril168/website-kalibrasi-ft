import httpx

base = "http://127.0.0.1:8000/api/v1"


def login(identifier, password="GantiSaya123!"):
    r = httpx.post(base + "/auth/login", json={"identifier": identifier, "password": password})
    return r


with httpx.Client(timeout=10) as client:
    owner_login = client.post(base + "/auth/login", json={"identifier": "mahasiswa@example.com", "password": "GantiSaya123!"})
    other_login = client.post(base + "/auth/login", json={"identifier": "mahasiswa2@example.com", "password": "GantiSaya123!"})
    staff_login = client.post(base + "/auth/login", json={"identifier": "pustakawan@example.com", "password": "GantiSaya123!"})

    owner_token = owner_login.json().get("access_token") if owner_login.status_code == 200 else None
    other_token = other_login.json().get("access_token") if other_login.status_code == 200 else None
    staff_token = staff_login.json().get("access_token") if staff_login.status_code == 200 else None

    created = client.post(
        base + "/consultations",
        headers={"Authorization": f"Bearer {owner_token}"},
        json={"category": "Informasi", "title": "Audit kepemilikan", "description": "Tiket audit Kelompok A"},
    ) if owner_token else None
    ticket_id = created.json().get("id") if created and created.status_code == 200 else None

    guest_detail = client.get(base + f"/consultations/{ticket_id}") if ticket_id else None
    other_detail = client.get(
        base + f"/consultations/{ticket_id}",
        headers={"Authorization": f"Bearer {other_token}"},
    ) if ticket_id and other_token else None
    staff_detail = client.get(
        base + f"/consultations/{ticket_id}",
        headers={"Authorization": f"Bearer {staff_token}"},
    ) if ticket_id and staff_token else None

    print({
        "owner_login": owner_login.status_code,
        "other_login": other_login.status_code,
        "staff_login": staff_login.status_code,
        "create_ticket": created.status_code if created else None,
        "ticket_id": ticket_id,
        "guest_detail": guest_detail.status_code if guest_detail else None,
        "other_mahasiswa_detail": other_detail.status_code if other_detail else None,
        "staff_detail": staff_detail.status_code if staff_detail else None,
    })
