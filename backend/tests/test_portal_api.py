from sqlalchemy import select
from uuid import uuid4

from app.models import (
    Author,
    Book,
    BookCopy,
    Category,
    DigitalCollection,
    Repository,
    Role,
    SatisfactionRating,
    StudyProgram,
    User,
)


def _seed(db_session):
    program = StudyProgram(name="Informatika UJI")
    db_session.add(program)
    db_session.flush()

    author = Author(name="Penulis Portal UJI")
    db_session.add(author)
    db_session.flush()

    book = Book(title="Buku Portal UJI", study_program_id=program.id, is_archived=False)
    book.authors = [author]
    db_session.add(book)
    db_session.flush()
    db_session.add(BookCopy(book_id=book.id, accession_number="PORTAL-001", availability_status="available", condition="good"))
    db_session.add(BookCopy(book_id=book.id, accession_number="PORTAL-002", availability_status="borrowed", condition="good"))

    archived_book = Book(title="Buku Arsip UJI", study_program_id=program.id, is_archived=True)
    db_session.add(archived_book)
    db_session.flush()
    db_session.add(BookCopy(book_id=archived_book.id, accession_number="PORTAL-003", availability_status="available", condition="good"))

    db_session.add(DigitalCollection(
        title="Digital Portal UJI", study_program_id=program.id, document_type="e-book",
        access_level="public", file_key=None, created_by=None,
    ))
    db_session.add(Repository(
        title="Repo Portal UJI", author_name="Mahasiswa UJI",
        study_program_id=program.id, document_type="skripsi", access_level="full_access",
    ))

    role = db_session.scalar(select(Role).where(Role.name == "mahasiswa"))
    if role is None:
        role = Role(name="mahasiswa")
        db_session.add(role)
        db_session.flush()

    user = User(
        name="Penilai UJI", email="penilai-portal@example.com",
        password_hash="x", role_id=role.id, is_active=True, token_version=0,
    )
    db_session.add(user)
    db_session.flush()
    db_session.add(SatisfactionRating(
        user_id=user.id, rating=4, source_type="loan", source_id=1,
    ))
    db_session.commit()
    return program


def test_public_stats_and_study_programs_tanpa_login(client, db_session):
    program = _seed(db_session)

    stats = client.get("/api/v1/public/stats")
    assert stats.status_code == 200
    body = stats.json()
    assert body["physical_books"] >= 1
    assert body["total_copies"] >= 2
    assert body["available_copies"] >= 1
    assert body["digital_collections"] >= 1
    assert body["repositories"] >= 1
    assert body["satisfaction"] == 80.0

    programs = client.get("/api/v1/public/study-programs")
    assert programs.status_code == 200
    data = programs.json()
    assert "items" in data and data["total"] >= 1
    item = next(p for p in data["items"] if p["id"] == program.id)
    assert item["book_count"] == 1
    assert item["repository_count"] == 1
    assert "degree" in item and "code" in item

    sibling_name = "Teknik UJI Sama"
    db_session.add_all([
        StudyProgram(name=sibling_name, degree="S1", code="X1S1"),
        StudyProgram(name=sibling_name, degree="D3", code="X1D3"),
    ])
    db_session.commit()
    siblings = [p for p in client.get("/api/v1/public/study-programs").json()["items"]
                if p["name"] == sibling_name]
    assert [p["degree"] for p in siblings] == ["S1", "D3"]
    assert [p["code"] for p in siblings] == ["X1S1", "X1D3"]

    # Paginasi
    paged = client.get("/api/v1/public/study-programs", params={"page": 1, "limit": 1})
    assert paged.status_code == 200
    assert len(paged.json()["items"]) == 1

    home = client.get("/api/v1/public/home")
    assert home.status_code == 200
    body = home.json()
    assert body["stats"]["physical_books"] >= 1
    assert any(p["id"] == program.id for p in body["study_programs"])
    assert any(b["title"] == "Buku Portal UJI" for b in body["latest_books"])
    assert any(d["title"] == "Digital Portal UJI" for d in body["latest_digital_collections"])
    assert any(r["title"] == "Repo Portal UJI" for r in body["latest_repositories"])
    assert "student_number" not in body["latest_repositories"][0]
    assert "library_name" in body and "faculty_name" in body


def test_public_catalog_listings_tanpa_login(client, db_session):
    _seed(db_session)
    for path in ("/api/v1/books", "/api/v1/digital-collections", "/api/v1/repositories"):
        response = client.get(path, params={"page": 1, "limit": 3})
        assert response.status_code == 200, path
        assert "items" in response.json()


def test_public_categories_return_active_types_with_descriptions(client, db_session):
    name = f"Buku Referensi {uuid4().hex}"
    db_session.add_all([
        Category(name=name, description="Kamus dan ensiklopedia"),
        Category(name=f"Kategori Arsip {uuid4().hex}", description="Tidak ditampilkan", is_active=False),
    ])
    db_session.commit()

    response = client.get("/api/v1/public/categories")

    assert response.status_code == 200
    body = response.json()
    assert body["total"] >= len(body["items"])
    assert any(item["name"] == name and item["description"] == "Kamus dan ensiklopedia"
               for item in body["items"])
    assert all(not item["name"].startswith("Kategori Arsip ") for item in body["items"])

    page = client.get("/api/v1/public/categories", params={"page": 1, "limit": 1})
    assert page.status_code == 200
    assert page.json()["limit"] == 1
    assert len(page.json()["items"]) == 1
