import base64
import re
import uuid
import zlib
from pathlib import Path

from sqlalchemy import select

from app.core.security import make_token
from app.models import Book, BookCopy, ClearanceDocument, Loan, LoanItem, User
from app.services.clearances import makassar_now


PASSWORD = "clearance-test-123"


def headers(make_user, role_name: str, suffix: str):
    user = make_user(
        email=f"{role_name}-{suffix}@clearance-test.example.com",
        password=PASSWORD,
        role_name=role_name,
        name="Wisdha Ahdiani, S.T., M.Sc" if role_name == "pustakawan" else None,
        student_number="E1E120777" if role_name == "mahasiswa" else ("199009232022032012" if role_name == "pustakawan" else None),
    )
    return {"Authorization": f"Bearer {make_token(user, 'access')}"}


def test_active_loans_block_approval_and_issue_and_fake_qr_is_rejected(client, db_session, make_user):
    student_headers = headers(make_user, "mahasiswa", "clearance")
    staff_headers = headers(make_user, "pustakawan", "clearance")

    created = client.post("/api/v1/clearances", headers=student_headers, json={"purpose": "Wisuda"})
    assert created.status_code == 200
    clearance_id = created.json()["id"]
    submitted = client.post(f"/api/v1/clearances/{clearance_id}/submit", headers=student_headers)
    assert submitted.status_code == 200
    review_queue = client.get("/api/v1/clearances/verification-queue", headers=staff_headers)
    assert review_queue.status_code == 200
    assert review_queue.json()["items"][0]["status"] == "Submitted"
    assert client.get("/api/v1/clearances/verification-queue", headers=student_headers).status_code == 403
    assert client.get("/api/v1/clearances/issuance", headers=student_headers).status_code == 403
    verified = client.patch(f"/api/v1/clearances/{clearance_id}/verify", headers=staff_headers, json={"notes": None})
    assert verified.status_code == 200

    student = db_session.scalar(select(User).where(User.email == "mahasiswa-clearance@clearance-test.example.com"))
    book = Book(title="Buku Clearance")
    db_session.add(book)
    db_session.flush()
    copy = BookCopy(book_id=book.id, accession_number=f"CLR-{uuid.uuid4().hex}", availability_status="borrowed")
    db_session.add(copy)
    db_session.flush()
    now = makassar_now()
    loan = Loan(user_id=student.id, status="Borrowed", requested_at=now, created_at=now, updated_at=now)
    db_session.add(loan)
    db_session.flush()
    db_session.add(LoanItem(loan_id=loan.id, book_id=book.id, copy_id=copy.id))
    db_session.commit()

    blocked = client.patch(f"/api/v1/clearances/{clearance_id}/approve", headers=staff_headers)
    assert blocked.status_code == 409
    fake = client.get("/api/v1/clearances/verify/KODE-PALS-U")
    assert fake.status_code == 404

    loan.status = "Returned"
    db_session.commit()
    approved = client.patch(f"/api/v1/clearances/{clearance_id}/approve", headers=staff_headers)
    assert approved.status_code == 200
    issuance_queue = client.get("/api/v1/clearances/issuance", headers=staff_headers)
    assert issuance_queue.status_code == 200
    assert issuance_queue.json()["items"][0]["status"] == "Approved"
    assert client.get("/api/v1/clearances/verification-queue", headers=staff_headers).json()["items"] == []

    issued = client.post(f"/api/v1/clearances/{clearance_id}/issue", headers=staff_headers)
    assert issued.status_code == 200
    code = issued.json()["verification_code"]
    assert code
    public = client.get(f"/api/v1/clearances/verify/{code}")
    assert public.status_code == 200
    assert public.json()["letter_number"]
    assert public.json()["student_number"] == "E1E120777"
    by_letter_number = client.get(
        "/api/v1/clearances/verify",
        params={"identifier": public.json()["letter_number"]},
    )
    assert by_letter_number.status_code == 200
    assert by_letter_number.json()["student_name"] == public.json()["student_name"]
    by_application_reference = client.get(
        "/api/v1/clearances/verify",
        params={"identifier": created.json()["reference_number"]},
    )
    assert by_application_reference.status_code == 404
    issued_queue = client.get("/api/v1/clearances/issuance", headers=staff_headers)
    assert issued_queue.json()["items"][0]["status"] == "Issued"

    letter = client.get(f"/api/v1/clearances/{clearance_id}/letter", headers=student_headers)
    assert letter.status_code == 200
    assert letter.headers["content-type"].startswith("application/pdf")


def _pdf_text(raw: bytes) -> str:
    streams = re.findall(rb"stream\s*\n(.*?)\s*endstream", raw, re.S)
    content = b""
    for stream in streams:
        for decode in (
            lambda s: zlib.decompress(s),
            lambda s: zlib.decompress(base64.a85decode(s, adobe=True)),
        ):
            try:
                content += decode(stream)
                break
            except Exception:
                pass
    return content.decode("latin1")


def test_verify_required_preview_and_manual_letter_number(client, db_session, make_user):
    tag = "preview-manual"
    student_headers = headers(make_user, "mahasiswa", tag)
    staff_headers = headers(make_user, "pustakawan", tag)
    other_headers = headers(make_user, "pimpinan", tag)

    created = client.post("/api/v1/clearances", headers=student_headers, json={"purpose": "Yudisium"})
    assert created.status_code == 200
    clearance_id = created.json()["id"]
    assert client.post(f"/api/v1/clearances/{clearance_id}/submit", headers=student_headers).status_code == 200

    # Persetujuan ditolak sebelum pustakawan melakukan verifikasi.
    assert client.patch(f"/api/v1/clearances/{clearance_id}/approve", headers=staff_headers).status_code == 409
    assert client.get(f"/api/v1/clearances/{clearance_id}/preview", headers=staff_headers).status_code == 409
    assert client.post(f"/api/v1/clearances/{clearance_id}/issue", headers=staff_headers).status_code == 409

    assert client.patch(f"/api/v1/clearances/{clearance_id}/verify", headers=staff_headers, json={"notes": None}).status_code == 200
    assert client.patch(f"/api/v1/clearances/{clearance_id}/approve", headers=staff_headers).status_code == 200

    assert client.get(f"/api/v1/clearances/{clearance_id}/preview", headers=student_headers).status_code == 403
    assert client.get(f"/api/v1/clearances/{clearance_id}/preview", headers=other_headers).status_code == 403
    assert client.post(f"/api/v1/clearances/{clearance_id}/issue", headers=student_headers).status_code == 403

    manual_number = "017/UN29.10.1.1.1/KP/2026"
    preview = client.get(
        f"/api/v1/clearances/{clearance_id}/preview",
        headers=staff_headers,
        params={"letter_number": manual_number},
    )
    assert preview.status_code == 200
    assert preview.headers["content-type"].startswith("application/pdf")
    assert "inline" in preview.headers["content-disposition"]
    assert preview.headers["x-letter-number"] == manual_number
    assert manual_number in _pdf_text(preview.content)

    issued = client.post(f"/api/v1/clearances/{clearance_id}/issue", headers=staff_headers,
                         json={"letter_number": manual_number})
    assert issued.status_code == 200
    assert issued.json()["letter_number"] == manual_number
    letter = client.get(f"/api/v1/clearances/{clearance_id}/letter", headers=student_headers)
    assert letter.status_code == 200
    assert manual_number in _pdf_text(letter.content)


def test_cancel_by_staff_invalidates_letter_and_signer_template(client, db_session, make_user):
    tag = "cancel"
    student_headers = headers(make_user, "mahasiswa", tag)
    staff_headers = headers(make_user, "pustakawan", tag)
    other_headers = headers(make_user, "pimpinan", tag)

    created = client.post("/api/v1/clearances", headers=student_headers, json={"purpose": "Wisuda"})
    assert created.status_code == 200
    clearance_id = created.json()["id"]
    assert client.post(f"/api/v1/clearances/{clearance_id}/submit", headers=student_headers).status_code == 200
    assert client.patch(f"/api/v1/clearances/{clearance_id}/verify", headers=staff_headers, json={"notes": None}).status_code == 200
    assert client.patch(f"/api/v1/clearances/{clearance_id}/approve", headers=staff_headers).status_code == 200

    number = "019/UN29.10.1.1.1/KP/2026"
    preview = client.get(f"/api/v1/clearances/{clearance_id}/preview", headers=staff_headers,
                         params={"letter_number": number})
    assert preview.status_code == 200
    pdf_text = _pdf_text(preview.content)
    assert "Koordinator Ruang Baca Fakultas Teknik," in pdf_text

    issued = client.post(f"/api/v1/clearances/{clearance_id}/issue", headers=staff_headers,
                         json={"letter_number": number})
    assert issued.status_code == 200
    code = issued.json()["verification_code"]

    assert client.post(f"/api/v1/clearances/{clearance_id}/cancel", headers=student_headers).status_code == 403
    assert client.post(f"/api/v1/clearances/{clearance_id}/cancel", headers=other_headers).status_code == 403
    cancelled = client.post(f"/api/v1/clearances/{clearance_id}/cancel", headers=staff_headers,
                            json={"notes": "Nomor surat salah ketik"})
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "Cancelled"
    assert cancelled.json()["notes"] == "Nomor surat salah ketik"
    assert client.post(f"/api/v1/clearances/{clearance_id}/cancel", headers=staff_headers).status_code == 409
    assert client.get(f"/api/v1/clearances/{clearance_id}/letter", headers=student_headers).status_code == 404
    assert client.get(f"/api/v1/clearances/verify/{code}").status_code == 404
    assert client.get(f"/api/v1/clearances/{clearance_id}/preview", headers=staff_headers).status_code == 409

    # Pengajuan baru dapat dibuat setelah pembatalan.
    again = client.post("/api/v1/clearances", headers=student_headers, json={"purpose": "Wisuda"})
    assert again.status_code == 200


def test_nip_from_staff_account_and_letter_number_skips_used(client, db_session, make_user):
    tag = "nip-seq"
    student_headers = headers(make_user, "mahasiswa", tag)
    staff_headers = headers(make_user, "pustakawan", tag)
    staff = db_session.scalar(select(User).where(User.email == f"pustakawan-{tag}@clearance-test.example.com"))
    staff.student_number = "199009232022032012"
    db_session.commit()

    created = client.post("/api/v1/clearances", headers=student_headers, json={"purpose": "Wisuda"})
    clearance_id = created.json()["id"]
    client.post(f"/api/v1/clearances/{clearance_id}/submit", headers=student_headers)
    client.patch(f"/api/v1/clearances/{clearance_id}/verify", headers=staff_headers, json={"notes": None})
    client.patch(f"/api/v1/clearances/{clearance_id}/approve", headers=staff_headers)

    from app.services.clearances import letter_number
    suggestion = letter_number(db_session)
    # Nomor saran sudah terpakai oleh pengajuan dibatalkan lain -> harus melewatinya.
    from app.models import Clearance
    from app.services.clearances import makassar_now
    other_student = make_user(
        email=f"mahasiswa-{tag}-2@clearance-test.example.com",
        password=PASSWORD,
        role_name="mahasiswa",
        student_number="E1E199999",
    )
    occupied = Clearance(user_id=other_student.id, reference_number=f"BP-{uuid.uuid4().hex[:8].upper()}",
                         status="Cancelled", letter_number=suggestion, submitted_at=makassar_now())
    db_session.add(occupied)
    db_session.commit()

    preview = client.get(f"/api/v1/clearances/{clearance_id}/preview", headers=staff_headers)
    assert preview.status_code == 200
    new_number = preview.headers["x-letter-number"]
    assert new_number != suggestion
    pdf_text = _pdf_text(preview.content)
    assert "Wisdha Ahdiani, S.T., M.Sc" in pdf_text
    assert "NIP.199009232022032012" in pdf_text

    duplicate = client.post(f"/api/v1/clearances/{clearance_id}/issue", headers=staff_headers,
                            json={"letter_number": suggestion})
    assert duplicate.status_code == 409
    assert duplicate.json()["detail"] == "Nomor surat sudah digunakan"

    issued = client.post(f"/api/v1/clearances/{clearance_id}/issue", headers=staff_headers,
                         json={"letter_number": new_number})
    assert issued.status_code == 200


def test_clearance_document_preview_checks_ownership_and_staff_access(client, db_session, make_user):
    owner_headers = headers(make_user, "mahasiswa", "document-owner")
    owner = db_session.scalar(select(User).where(User.email == "mahasiswa-document-owner@clearance-test.example.com"))
    owner.student_number = "E1E120777-OWNER"
    db_session.commit()
    other_headers = headers(make_user, "mahasiswa", "document-other")
    staff_headers = headers(make_user, "pustakawan", "document")
    pimpinan_headers = headers(make_user, "pimpinan", "document")

    created = client.post("/api/v1/clearances", headers=owner_headers, json={"purpose": "Yudisium"})
    clearance_id = created.json()["id"]
    uploaded = client.post(
        f"/api/v1/clearances/{clearance_id}/documents",
        headers=owner_headers,
        files={"file": ("dokumen.pdf", b"%PDF-1.4\nisi uji", "application/pdf")},
    )
    assert uploaded.status_code == 200
    document_id = uploaded.json()["id"]
    document = db_session.get(ClearanceDocument, document_id)
    path = Path(__file__).resolve().parents[1] / "uploads" / "clearance_documents" / document.file_key
    try:
        owner_preview = client.get(
            f"/api/v1/clearances/{clearance_id}/documents/{document_id}",
            headers=owner_headers,
        )
        assert owner_preview.status_code == 200
        assert owner_preview.content.startswith(b"%PDF-")
        assert client.get(
            f"/api/v1/clearances/{clearance_id}/documents/{document_id}",
            headers=staff_headers,
        ).status_code == 200
        assert client.get(
            f"/api/v1/clearances/{clearance_id}/documents/{document_id}",
            headers=other_headers,
        ).status_code == 403
        assert client.get(
            f"/api/v1/clearances/{clearance_id}/documents/{document_id}",
            headers=pimpinan_headers,
        ).status_code == 403
    finally:
        path.unlink(missing_ok=True)
