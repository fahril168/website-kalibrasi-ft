import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.core import document_storage
from app.core.config import settings
from app.core.security import make_token
from app.models import AccessLog, AuditLog, DigitalCollection, Repository, StudyProgram

PDF_CONTENT = b"%PDF-1.4\nKALIBRASI FT\n%%EOF"
PASSWORD = "dokumen-test-123"


@pytest.fixture
def private_document_storage(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "document_storage_dir", tmp_path)
    return tmp_path


def auth_header(client: TestClient, make_user, role_name: str, suffix: str):
    email = f"{role_name}-{suffix}@documents-test.example.com"
    user = make_user(
        email=email,
        password=PASSWORD,
        role_name=role_name,
        student_number="E1E120001" if role_name == "mahasiswa" else None,
    )
    token = make_token(user, "access")
    return {"Authorization": f"Bearer {token}"}


def add_private_pdf(db_session, path, item) -> str:
    file_key = uuid.uuid4().hex
    path.mkdir(parents=True, exist_ok=True)
    (path / f"{file_key}.pdf").write_bytes(PDF_CONTENT)
    item.file_key = file_key
    item.original_filename = "dokumen.pdf"
    item.file_size = len(PDF_CONTENT)
    db_session.add(item)
    db_session.commit()
    return file_key


@pytest.mark.parametrize(
    ("access_level", "guest_status", "student_status"),
    [
        ("public", 200, 200),
        ("restricted", 401, 200),
        ("external", 409, 409),
        ("metadata_only", 403, 403),
    ],
)
def test_hak_akses_koleksi_digital_untuk_tamu_dan_mahasiswa(
    client,
    db_session,
    make_user,
    private_document_storage,
    access_level,
    guest_status,
    student_status,
):
    item = DigitalCollection(
        title=f"Koleksi {access_level}",
        authors="Penulis Digital",
        document_type="ebook",
        abstract="Abstrak koleksi digital.",
        access_level=access_level,
        external_url="https://example.org/koleksi"
        if access_level == "external"
        else None,
    )
    if access_level != "external":
        add_private_pdf(db_session, private_document_storage, item)
    else:
        db_session.add(item)
        db_session.commit()
    headers = auth_header(client, make_user, "mahasiswa", access_level)

    guest_access = client.get(f"/api/v1/digital-collections/{item.id}/access").json()
    student_access = client.get(
        f"/api/v1/digital-collections/{item.id}/access", headers=headers
    ).json()
    guest_file = client.get(f"/api/v1/digital-collections/{item.id}/file")
    student_file = client.get(
        f"/api/v1/digital-collections/{item.id}/file", headers=headers
    )

    assert guest_file.status_code == guest_status
    assert student_file.status_code == student_status
    assert guest_access["can_preview"] is (access_level == "public")
    assert student_access["can_preview"] is (access_level in {"public", "restricted"})
    assert guest_access["can_open_external"] is (access_level == "external")
    assert student_access["can_open_external"] is (access_level == "external")
    if access_level == "external":
        assert guest_access["external_url"] == "https://example.org/koleksi"
    if access_level == "restricted":
        assert guest_access["requires_login"] is True
        assert student_access["requires_login"] is False


@pytest.mark.parametrize(
    ("access_level", "guest_status", "student_status", "guest_abstract", "student_abstract"),
    [
        ("full_access", 200, 200, True, True),
        ("restricted", 401, 200, False, True),
        ("metadata_only", 403, 403, False, False),
        ("abstract_only", 403, 403, True, True),
    ],
)
def test_hak_akses_repositori_dan_privasi_nim(
    client,
    db_session,
    make_user,
    private_document_storage,
    access_level,
    guest_status,
    student_status,
    guest_abstract,
    student_abstract,
):
    item = Repository(
        title=f"Karya {access_level}",
        author_name="Penulis Repository",
        student_number="E1E120099",
        supervisor_name="Dosen Pembimbing",
        document_type="skripsi",
        abstract="Abstrak karya ilmiah.",
        access_level=access_level,
    )
    add_private_pdf(db_session, private_document_storage, item)
    headers = auth_header(client, make_user, "mahasiswa", access_level)

    guest_detail = client.get(f"/api/v1/repositories/{item.id}")
    guest_list = client.get("/api/v1/repositories").json()["items"]
    student_detail = client.get(
        f"/api/v1/repositories/{item.id}", headers=headers
    )
    guest_access = client.get(f"/api/v1/repositories/{item.id}/access")
    student_access = client.get(
        f"/api/v1/repositories/{item.id}/access", headers=headers
    )
    guest_file = client.get(f"/api/v1/repositories/{item.id}/file")
    student_file = client.get(
        f"/api/v1/repositories/{item.id}/file", headers=headers
    )

    assert guest_file.status_code == guest_status
    assert student_file.status_code == student_status
    assert "student_number" not in guest_detail.json()
    assert "student_number" not in guest_list[0]
    assert student_detail.json()["student_number"] == "E1E120099"
    assert bool(guest_detail.json()["abstract"]) is guest_abstract
    assert bool(student_detail.json()["abstract"]) is student_abstract
    assert guest_access.json()["can_view_abstract"] is guest_abstract
    assert student_access.json()["can_view_abstract"] is student_abstract
    if access_level == "restricted":
        assert guest_access.json()["requires_login"] is True
        assert student_access.json()["requires_login"] is False


def test_unggah_pdf_dibatasi_dan_berkas_tidak_dapat_diambil_dari_url_tebakan(
    client, db_session, make_user, private_document_storage, monkeypatch
):
    staff_headers = auth_header(client, make_user, "pustakawan", "upload")
    item = DigitalCollection(
        title="Dokumen unggahan",
        document_type="ebook",
        access_level="public",
    )
    db_session.add(item)
    db_session.commit()

    upload = client.post(
        f"/api/v1/digital-collections/{item.id}/file",
        headers=staff_headers,
        files={"file": ("..\\folder\\naskah.pdf", PDF_CONTENT, "application/pdf")},
    )

    assert upload.status_code == 200
    assert upload.json()["original_filename"] == "naskah.pdf"
    assert "file_key" not in upload.json()
    file_key = db_session.scalar(
        select(DigitalCollection.file_key).where(DigitalCollection.id == item.id)
    )
    assert file_key is not None
    assert (private_document_storage / f"{file_key}.pdf").read_bytes() == PDF_CONTENT

    public_file = client.get(f"/api/v1/digital-collections/{item.id}/file")
    guessed_path = client.get(f"/private_documents/{file_key}.pdf")
    assert public_file.status_code == 200
    assert public_file.content == PDF_CONTENT
    assert public_file.headers["x-content-type-options"] == "nosniff"
    assert public_file.headers["cache-control"] == "private, no-store"
    assert guessed_path.status_code == 404

    item.access_level = "restricted"
    db_session.commit()
    guessed_restricted_file = client.get(
        f"/api/v1/digital-collections/{item.id}/file"
    )
    assert guessed_restricted_file.status_code == 401

    denied_logs = db_session.scalars(
        select(AccessLog)
        .where(
            AccessLog.resource_type == "digital_collection",
            AccessLog.action == "DENIED",
        )
        .order_by(AccessLog.id.desc())
    ).all()
    assert denied_logs
    assert denied_logs[-1].outcome == "login_required"
    assert db_session.scalar(
        select(AccessLog.id).where(
            AccessLog.resource_type == "digital_collection",
            AccessLog.action == "DOWNLOAD",
            AccessLog.outcome == "allowed",
        )
    ) is not None


def test_pdf_menolak_mime_signature_dan_ukuran_tidak_valid(
    client, db_session, make_user, monkeypatch
):
    staff_headers = auth_header(client, make_user, "pustakawan", "validation")
    item = DigitalCollection(
        title="Validasi PDF", document_type="modul", access_level="public"
    )
    db_session.add(item)
    db_session.commit()
    endpoint = f"/api/v1/digital-collections/{item.id}/file"

    bad_mime = client.post(
        endpoint,
        headers=staff_headers,
        files={"file": ("dokumen.pdf", PDF_CONTENT, "application/octet-stream")},
    )
    bad_signature = client.post(
        endpoint,
        headers=staff_headers,
        files={"file": ("dokumen.pdf", b"bukan PDF", "application/pdf")},
    )
    monkeypatch.setattr(settings, "max_document_size_bytes", 8)
    too_large = client.post(
        endpoint,
        headers=staff_headers,
        files={"file": ("dokumen.pdf", b"%PDF-1234", "application/pdf")},
    )

    assert bad_mime.status_code == 415
    assert bad_signature.status_code == 415
    assert too_large.status_code == 413


def test_mahasiswa_tidak_dapat_mengelola_koleksi_digital_atau_repositori(
    client, db_session, make_user
):
    headers = auth_header(client, make_user, "mahasiswa", "write")
    digital_payload = {
        "title": "Dokumen ditolak",
        "document_type": "ebook",
        "access_level": "public",
    }
    repository_payload = {
        "title": "Karya ditolak",
        "author_name": "Mahasiswa",
        "document_type": "skripsi",
        "access_level": "full_access",
    }

    assert client.post(
        "/api/v1/digital-collections", headers=headers, json=digital_payload
    ).status_code == 403
    assert client.post(
        "/api/v1/repositories", headers=headers, json=repository_payload
    ).status_code == 403


def test_petugas_dapat_mengelola_dan_mengarsipkan_koleksi_digital(
    client, db_session, make_user
):
    headers = auth_header(client, make_user, "pustakawan", "crud")
    digital = {
        "title": "Referensi Teknik",
        "authors": "Lembaga Teknik",
        "document_type": "referensi_penelitian",
        "access_level": "public",
    }
    created_collection = client.post(
        "/api/v1/digital-collections", headers=headers, json=digital
    )
    assert created_collection.status_code == 201
    collection_id = created_collection.json()["id"]
    updated_collection = client.put(
        f"/api/v1/digital-collections/{collection_id}",
        headers=headers,
        json={**digital, "title": "Referensi Teknik Edisi Baru"},
    )
    assert updated_collection.status_code == 200
    assert updated_collection.json()["title"] == "Referensi Teknik Edisi Baru"
    assert client.delete(
        f"/api/v1/digital-collections/{collection_id}", headers=headers
    ).status_code == 204
    assert client.get(f"/api/v1/digital-collections/{collection_id}").status_code == 404

    repository = {
        "title": "Analisis Struktur",
        "author_name": "Mahasiswa Teknik",
        "student_number": "E1E120088",
        "document_type": "skripsi",
        "access_level": "restricted",
    }
    created_repository = client.post(
        "/api/v1/repositories", headers=headers, json=repository
    )
    assert created_repository.status_code == 201
    repository_id = created_repository.json()["id"]
    access_update = client.patch(
        f"/api/v1/repositories/{repository_id}/access",
        headers=headers,
        json={"access_level": "abstract_only"},
    )
    assert access_update.status_code == 200
    metadata_update = client.put(
        f"/api/v1/repositories/{repository_id}",
        headers=headers,
        json={**repository, "title": "Analisis Struktur Baja"},
    )
    assert metadata_update.status_code == 200
    assert client.delete(
        f"/api/v1/repositories/{repository_id}", headers=headers
    ).status_code == 204

    actions = set(db_session.scalars(select(AuditLog.action)).all())
    assert {
        "CREATE_DIGITAL_COLLECTION",
        "UPDATE_DIGITAL_COLLECTION",
        "ARCHIVE_DIGITAL_COLLECTION",
        "CREATE_REPOSITORY",
        "UPDATE_REPOSITORY_ACCESS",
        "UPDATE_REPOSITORY",
        "ARCHIVE_REPOSITORY",
    } <= actions


def test_filter_opsi_dan_label_koleksi_digital_publik(client, db_session):
    """Opsi filter dan label tampilan koleksi digital tersedia tanpa login."""
    program = StudyProgram(name="Teknik Filter Digital UJI")
    db_session.add(program)
    db_session.flush()

    item = DigitalCollection(
        title="Modul Filter Publik UJI",
        authors="Tim UJI",
        publication_year=2026,
        document_type="modul",
        abstract="Ringkasan modul uji.",
        access_level="public",
        study_program_id=program.id,
        original_filename="modul.pdf",
        file_size=1024 * 1024,
    )
    db_session.add(item)
    db_session.commit()

    filters = client.get("/api/v1/digital-collections/filters")
    assert filters.status_code == 200
    data = filters.json()
    assert any(p["id"] == program.id for p in data["study_programs"])
    assert any(d["value"] == "modul" and d["label"] == "Modul Pembelajaran" for d in data["document_types"])
    assert 2026 in data["publication_years"]

    listing = client.get(
        "/api/v1/digital-collections",
        params={"document_type": "modul", "study_program_id": program.id},
    )
    assert listing.status_code == 200
    results = listing.json()["items"]
    assert any(r["title"] == "Modul Filter Publik UJI" for r in results)
    target = next(r for r in results if r["title"] == "Modul Filter Publik UJI")
    assert target["document_type_label"] == "Modul Pembelajaran"
    assert target["file_format"] == "PDF"
    assert target["access_label"] == "Akses Terbuka"

    assert client.post(
        "/api/v1/digital-collections",
        json={"title": "Tanpa Login", "document_type": "ebook"},
    ).status_code == 401
