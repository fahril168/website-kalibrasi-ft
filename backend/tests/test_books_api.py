from sqlalchemy import select
from uuid import uuid4

from app.models import Author, Book, BookCopy, Category, Role, User


def auth_header(client, make_user, *, role: str = "mahasiswa", email: str | None = None) -> dict[str, str]:
    email = email or f"{role}@example.com"
    make_user(email=email, password="rahasia123", role_name=role, name=role.title())
    response = client.post("/api/v1/auth/login", json={"identifier": email, "password": "rahasia123"})
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def seed_catalog(db_session):
    cat = Category(name="Informatika")
    db_session.add(cat)
    db_session.flush()
    author = Author(name="Andi Penulis")
    db_session.add(author)
    db_session.flush()

    available = Book(title="Algoritma Dasar", publisher="Erlangga", publication_year=2020,
                     category_id=cat.id, keywords="algoritma", shelf_location="D-01")
    available.authors = [author]
    db_session.add(available)
    db_session.flush()
    db_session.add(BookCopy(book_id=available.id, accession_number="A001", availability_status="available", condition="good"))
    db_session.add(BookCopy(book_id=available.id, accession_number="A002", availability_status="borrowed", condition="good"))

    no_stock = Book(title="Jaringan Lanjut", publisher="Andi", publication_year=2021,
                    category_id=cat.id, keywords=None, shelf_location=None,
                    description=None)
    no_stock.authors = []
    db_session.add(no_stock)
    db_session.flush()
    db_session.add(BookCopy(book_id=no_stock.id, accession_number="B001", availability_status="borrowed", condition="good"))

    db_session.commit()
    return cat, available, no_stock


def test_books_list_shows_out_of_stock_and_handles_empty_metadata(client, db_session, make_user) -> None:
    headers = auth_header(client, make_user)
    _, available, no_stock = seed_catalog(db_session)

    response = client.get("/api/v1/books", params={"limit": 100}, headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["total"] >= 2

    by_id = {item["id"]: item for item in data["items"]}
    assert by_id[available.id]["available_copies"] == 1
    assert by_id[available.id]["is_available"] is True

    assert by_id[no_stock.id]["total_copies"] == 1
    assert by_id[no_stock.id]["available_copies"] == 0
    assert by_id[no_stock.id]["is_available"] is False
    assert by_id[no_stock.id]["publisher"] is not None

    # metadata kosong tidak merusak pencarian
    q = client.get("/api/v1/books", params={"q": "Jaringan"}, headers=headers)
    assert q.status_code == 200
    titles = [item["title"] for item in q.json()["items"]]
    assert "Jaringan Lanjut" in titles


def test_books_filters_autocomplete_and_detail(client, db_session, make_user) -> None:
    headers = auth_header(client, make_user)
    cat, available, _ = seed_catalog(db_session)

    by_cat = client.get(f"/api/v1/books?category_id={cat.id}", headers=headers)
    assert by_cat.status_code == 200
    assert by_cat.json()["total"] == 2
    assert all(item["category"]["id"] == cat.id for item in by_cat.json()["items"])

    auto = client.get("/api/v1/books/autocomplete", params={"q": "Algo"}, headers=headers)
    assert auto.status_code == 200
    assert "Algoritma Dasar" in auto.json()

    detail = client.get(f"/api/v1/books/{available.id}", headers=headers)
    assert detail.status_code == 200
    body = detail.json()
    assert body["title"] == "Algoritma Dasar"
    assert body["authors"][0]["name"] == "Andi Penulis"
    assert "classification_code" not in body

    copies = client.get(f"/api/v1/books/{available.id}/copies", headers=headers)
    assert copies.status_code == 200
    assert len(copies.json()) == 2


def test_mahasiswa_cannot_write_but_pustakawan_can(client, db_session, make_user) -> None:
    mhs = auth_header(client, make_user, role="mahasiswa", email="mhs@example.com")
    denied = client.post("/api/v1/books", headers=mhs, json={"title": "Baru"})
    assert denied.status_code == 403

    staff = auth_header(client, make_user, role="pustakawan", email="pustakawan@example.com")
    cat = Category(name="Mesin")
    db_session.add(cat)
    db_session.commit()

    created = client.post("/api/v1/books", headers=staff, json={
        "title": "Buku Uji",
        "category_id": cat.id,
        "author_ids": [],
    })
    assert created.status_code == 201
    book_id = created.json()["id"]

    archived = client.delete(f"/api/v1/books/{book_id}", headers=staff)
    assert archived.status_code == 204

    detail = client.get(f"/api/v1/books/{book_id}", headers=staff)
    assert detail.status_code == 404


def test_catalog_filters_availability_status_and_sort(client, db_session) -> None:
    """Opsi filter katalog, status ketersediaan, dan urutan tersedia terbanyak."""
    from app.models import StudyProgram

    program = StudyProgram(name="Teknik UJI Katalog")
    db_session.add(program)
    db_session.flush()
    cat, available, _ = seed_catalog(db_session)

    banyak = Book(title="Buku Banyak Eksemplar", publication_year=2026,
                  category_id=cat.id, study_program_id=program.id)
    db_session.add(banyak)
    db_session.flush()
    for i in range(3):
        db_session.add(BookCopy(book_id=banyak.id, accession_number=f"MANY-{i}",
                                availability_status="available", condition="good"))

    limited = Book(title="Buku Tersisa Satu", publication_year=2025,
                   category_id=cat.id, study_program_id=program.id)
    db_session.add(limited)
    db_session.flush()
    db_session.add(BookCopy(book_id=limited.id, accession_number="LIM-1",
                            availability_status="available", condition="good"))
    db_session.commit()

    filters = client.get("/api/v1/books/filters")
    assert filters.status_code == 200
    data = filters.json()
    assert any(p["id"] == program.id for p in data["study_programs"])
    assert any(c["id"] == cat.id for c in data["categories"])
    assert 2026 in data["publication_years"]
    assert {o["value"] for o in data["availability"]} == {"available", "limited", "unavailable"}

    all_books = client.get("/api/v1/books", params={"limit": 100}).json()["items"]
    by_title = {item["title"]: item for item in all_books}
    assert by_title["Buku Banyak Eksemplar"]["availability_status"] == "available"
    assert by_title["Buku Banyak Eksemplar"]["availability_badge"] == "Tersedia (3)"
    assert by_title["Buku Tersisa Satu"]["availability_status"] == "limited"
    assert by_title["Buku Tersisa Satu"]["availability_badge"] == "Tersisa 1"
    assert by_title["Jaringan Lanjut"]["availability_status"] == "unavailable"
    assert by_title["Jaringan Lanjut"]["availability_badge"] == "Dipinjam Semua"

    res_available = client.get("/api/v1/books", params={"availability": "available", "category_id": cat.id})
    assert res_available.status_code == 200
    assert [item["title"] for item in res_available.json()["items"]] == ["Buku Banyak Eksemplar"]

    res_limited = client.get("/api/v1/books", params={"availability": "limited", "category_id": cat.id})
    assert res_limited.status_code == 200
    assert {item["title"] for item in res_limited.json()["items"]} == {
        "Algoritma Dasar", "Buku Tersisa Satu",
    }

    res_unavailable = client.get("/api/v1/books", params={"availability": "unavailable", "category_id": cat.id})
    assert res_unavailable.status_code == 200
    assert [item["title"] for item in res_unavailable.json()["items"]] == ["Jaringan Lanjut"]

    sorted_books = client.get("/api/v1/books", params={"sort": "available", "study_program_id": program.id})
    assert sorted_books.status_code == 200
    assert sorted_books.json()["items"][0]["title"] == "Buku Banyak Eksemplar"

    # Endpoint filter publik, tulis tetap ditolak tanpa login
    assert client.post("/api/v1/books", json={"title": "Tanpa Login"}).status_code == 401


def test_category_and_study_program_filters_remain_independent(client, db_session):
    from app.models import StudyProgram

    suffix = uuid4().hex
    category = Category(name=f"Buku Fiksi {suffix}")
    other_category = Category(name=f"Buku Referensi {suffix}")
    program = StudyProgram(name=f"Teknik UJI Filter {suffix}")
    other_program = StudyProgram(name=f"Informatika UJI Filter {suffix}")
    db_session.add_all([category, other_category, program, other_program])
    db_session.flush()
    db_session.add_all([
        Book(title="Fiksi Teknik", category_id=category.id, study_program_id=program.id),
        Book(title="Referensi Teknik", category_id=other_category.id, study_program_id=program.id),
        Book(title="Fiksi Informatika", category_id=category.id, study_program_id=other_program.id),
    ])
    db_session.commit()

    category_only = client.get("/api/v1/books", params={"category_id": category.id})
    assert {book["title"] for book in category_only.json()["items"]} == {
        "Fiksi Teknik", "Fiksi Informatika",
    }

    program_only = client.get("/api/v1/books", params={"study_program_id": program.id})
    assert {book["title"] for book in program_only.json()["items"]} == {
        "Fiksi Teknik", "Referensi Teknik",
    }

    combined = client.get(
        "/api/v1/books",
        params={"category_id": category.id, "study_program_id": program.id},
    )
    assert [book["title"] for book in combined.json()["items"]] == ["Fiksi Teknik"]

    filters = client.get(
        "/api/v1/books/filters",
        params={"category_id": category.id, "study_program_id": program.id},
    )
    assert {item["id"] for item in filters.json()["categories"]} == {
        category.id, other_category.id,
    }
    assert {item["id"] for item in filters.json()["study_programs"]} == {
        program.id, other_program.id,
    }


def test_study_program_options_include_degree(client, db_session):
    from app.models import StudyProgram

    name = f"Teknik UJI Jenjang {uuid4().hex}"
    programs = [
        StudyProgram(name=name, degree="D3"),
        StudyProgram(name=name, degree="S1"),
    ]
    db_session.add_all(programs)
    db_session.commit()

    response = client.get("/api/v1/study-programs")

    assert response.status_code == 200
    options = [item for item in response.json() if item["name"] == name]
    assert [(item["name"], item["degree"]) for item in options] == [
        (name, "S1"),
        (name, "D3"),
    ]


def test_author_search_and_create_are_role_protected(client, make_user):
    suffix = uuid4().hex
    author_name = f"Penulis Baru {suffix}"

    assert client.post("/api/v1/authors", json={"name": author_name}).status_code == 401

    student = auth_header(
        client, make_user, role="mahasiswa", email=f"mhs-{suffix}@example.com"
    )
    assert client.post(
        "/api/v1/authors", headers=student, json={"name": author_name}
    ).status_code == 403

    librarian = auth_header(
        client, make_user, role="pustakawan", email=f"pustakawan-{suffix}@example.com"
    )
    created = client.post(
        "/api/v1/authors",
        headers=librarian,
        json={"name": f"  {author_name}  "},
    )
    assert created.status_code == 201
    author = created.json()
    assert author["name"] == author_name

    duplicate = client.post(
        "/api/v1/authors",
        headers=librarian,
        json={"name": author_name.upper()},
    )
    assert duplicate.status_code == 409

    search = client.get(
        "/api/v1/authors/search",
        params={"q": author_name, "page": 1, "limit": 1},
    )
    assert search.status_code == 200
    assert search.json()["total"] == 1
    assert search.json()["items"][0] == author
