from datetime import date, datetime
from pathlib import Path
from typing import List, Literal, Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, Field, HttpUrl
from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.orm import Session, selectinload

from ..core.audit import audit
from ..core.database import get_db
from ..core.security import current_user, optional_current_user, require_role
from ..core.config import settings
from ..models import Author, Book, BookCopy, Category, SearchLog, StudyProgram, User

router = APIRouter(prefix="/books", tags=["books"])

COVER_DIR = settings.uploads_dir / "covers"
DEFAULT_COVER_DIR = Path(__file__).resolve().parents[2] / "uploads" / "covers"
BUNDLED_COVER_DIR = Path(__file__).resolve().parents[1] / "static_covers"
COVER_MAX_BYTES = 2 * 1024 * 1024
COVER_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}


def _cover_media_type(path: Path) -> str:
    return {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp"}.get(path.suffix.lower(), "application/octet-stream")


def _sniff_cover(content: bytes) -> str | None:
    if content.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if content.startswith(b"RIFF") and len(content) >= 12 and content[8:12] == b"WEBP":
        return "image/webp"
    return None


class BookCopyOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    accession_number: str
    condition: str
    availability_status: str
    rack_location: Optional[str] = None
    acquired_at: Optional[date] = None

class BookCopyCreate(BaseModel):
    accession_number: str = Field(min_length=1, max_length=50)
    condition: str = Field(default="good", min_length=1, max_length=30)
    availability_status: str = Field(default="available", min_length=1, max_length=30)
    rack_location: Optional[str] = Field(default=None, max_length=100)
    acquired_at: Optional[date] = None


class BookCopyUpdate(BaseModel):
    accession_number: Optional[str] = Field(default=None, min_length=1, max_length=50)
    condition: Optional[str] = Field(default=None, min_length=1, max_length=30)
    availability_status: Optional[str] = Field(default=None, min_length=1, max_length=30)
    rack_location: Optional[str] = Field(default=None, max_length=100)
    acquired_at: Optional[date] = None


class AuthorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class StudyProgramOut(BaseModel):
    id: int
    name: str


class BookOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    isbn: Optional[str] = None
    publisher: Optional[str] = None
    publication_year: Optional[int] = None
    category: Optional[CategoryOut] = None
    study_program_id: Optional[int] = None
    study_program: Optional[StudyProgramOut] = None
    authors: List[AuthorOut] = Field(default_factory=list)
    shelf_location: Optional[str] = None
    description: Optional[str] = None
    keywords: Optional[str] = None
    cover_image: Optional[str] = None
    total_copies: int
    available_copies: int
    is_available: bool
    availability_label: str
    availability_status: str
    availability_badge: str
    is_archived: bool

class BookCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    isbn: Optional[str] = Field(default=None, max_length=20)
    publisher: Optional[str] = Field(default=None, max_length=150)
    publication_year: Optional[int] = None
    category_id: Optional[int] = None
    study_program_id: Optional[int] = None
    shelf_location: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = None
    keywords: Optional[str] = Field(default=None, max_length=255)
    cover_image: Optional[HttpUrl] = Field(default=None, max_length=255)
    author_ids: List[int] = Field(default_factory=list)


class CoverUpdate(BaseModel):
    cover_image: Optional[HttpUrl] = Field(default=None, max_length=255)


class BookUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    isbn: Optional[str] = Field(default=None, max_length=20)
    publisher: Optional[str] = Field(default=None, max_length=150)
    publication_year: Optional[int] = None
    category_id: Optional[int] = None
    study_program_id: Optional[int] = None
    shelf_location: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = None
    keywords: Optional[str] = Field(default=None, max_length=255)
    cover_image: Optional[HttpUrl] = Field(default=None, max_length=255)
    author_ids: Optional[List[int]] = None


def serialize_book(book: Book) -> dict:
    copies = [copy for copy in book.copies if copy.availability_status != "withdrawn"]
    total = len(copies)
    available = sum(1 for copy in copies if copy.availability_status == "available")
    if available == 0:
        status, badge = "unavailable", "Dipinjam Semua"
    elif available == 1:
        status, badge = "limited", "Tersisa 1"
    else:
        status, badge = "available", f"Tersedia ({available})"

    return {
        "id": book.id,
        "title": book.title,
        "isbn": book.isbn,
        "publisher": book.publisher,
        "publication_year": book.publication_year,
        "category": {"id": book.category.id, "name": book.category.name} if book.category else None,
        "study_program_id": book.study_program_id,
        "study_program": (
            {"id": book.study_program.id, "name": book.study_program.name}
            if book.study_program
            else None
        ),
        "authors": [{"id": a.id, "name": a.name} for a in book.authors],
        "shelf_location": book.shelf_location,
        "description": book.description,
        "keywords": book.keywords,
        "cover_image": book.cover_image,
        "total_copies": total,
        "available_copies": available,
        "is_available": available > 0,
        "availability_label": "Tersedia" if available else "Tidak tersedia",
        "availability_status": status,
        "availability_badge": badge,
        "is_archived": book.is_archived,
    }


def _book_or_404(db: Session, book_id: int, *, include_archived: bool = False) -> Book:
    book = db.scalar(
        select(Book)
        .options(
            selectinload(Book.copies),
            selectinload(Book.authors),
            selectinload(Book.category),
            selectinload(Book.study_program),
        )
        .where(Book.id == book_id)
    )
    if not book or (book.is_archived and not include_archived):
        raise HTTPException(404, "Buku tidak ditemukan")
    return book


def _validate_book_references(
    db: Session,
    category_id: int | None,
    study_program_id: int | None,
    author_ids: list[int] | None,
) -> list[Author] | None:
    if category_id is not None and db.get(Category, category_id) is None:
        raise HTTPException(404, "Kategori tidak ditemukan")
    if study_program_id is not None and db.get(StudyProgram, study_program_id) is None:
        raise HTTPException(404, "Program studi tidak ditemukan")
    if author_ids is None:
        return None
    authors = db.scalars(select(Author).where(Author.id.in_(set(author_ids)))).all()
    if len(authors) != len(set(author_ids)):
        raise HTTPException(404, "Penulis tidak ditemukan")
    return authors


@router.get("", response_model=dict)
def get_books(
    q: Optional[str] = Query(default=None, max_length=255),
    category_id: Optional[int] = None,
    study_program_id: Optional[int] = None,
    publication_year: Optional[int] = None,
    availability: Literal["available", "limited", "unavailable", "in_stock"] | None = None,
    sort: Literal["newest", "oldest", "title", "available"] = "newest",
    page: int = Query(1, ge=1),
    limit: int = Query(12, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User | None = Depends(optional_current_user),
):
    stmt = (
        select(Book)
        .options(
            selectinload(Book.copies),
            selectinload(Book.authors),
            selectinload(Book.category),
            selectinload(Book.study_program),
        )
        .where(Book.is_archived.is_(False))
    )
    query = q.strip() if q else ""

    if query:
        term = f"%{query.lower()}%"
        stmt = stmt.where(
            or_(
                func.lower(func.coalesce(Book.title, "")).like(term),
                Book.authors.any(func.lower(Author.name).like(term)),
                Book.category.has(func.lower(Category.name).like(term)),
                Book.study_program.has(func.lower(StudyProgram.name).like(term)),
                func.lower(func.coalesce(Book.publisher, "")).like(term),
                func.lower(func.coalesce(Book.isbn, "")).like(term),
                func.lower(func.coalesce(Book.keywords, "")).like(term),
                func.lower(func.coalesce(Book.description, "")).like(term),
                cast(Book.publication_year, String).like(term),
            )
        )

    if category_id is not None:
        stmt = stmt.where(Book.category_id == category_id)
    if study_program_id is not None:
        stmt = stmt.where(Book.study_program_id == study_program_id)
    if publication_year is not None:
        stmt = stmt.where(Book.publication_year == publication_year)
    available_count = (
        select(func.count(BookCopy.id))
        .where(
            BookCopy.book_id == Book.id,
            BookCopy.availability_status == "available",
        )
        .correlate(Book)
        .scalar_subquery()
    )
    if availability == "available":
        stmt = stmt.where(available_count >= 2)
    elif availability == "limited":
        stmt = stmt.where(available_count == 1)
    elif availability == "unavailable":
        stmt = stmt.where(available_count == 0)
    elif availability == "in_stock":
        stmt = stmt.where(available_count >= 1)

    if sort == "oldest":
        stmt = stmt.order_by(Book.created_at.asc(), Book.id.asc())
    elif sort == "title":
        stmt = stmt.order_by(Book.title.asc(), Book.id.asc())
    elif sort == "available":
        stmt = stmt.order_by(available_count.desc(), Book.created_at.desc(), Book.id.desc())
    else:
        stmt = stmt.order_by(Book.created_at.desc(), Book.id.desc())

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = db.scalar(count_stmt) or 0

    offset = (page - 1) * limit
    books = db.scalars(stmt.offset(offset).limit(limit)).all()

    filters = {
        "category_id": category_id,
        "study_program_id": study_program_id,
        "publication_year": publication_year,
        "availability": availability,
    }
    if query or any(value is not None for value in filters.values()):
        db.add(
            SearchLog(
                user_id=user.id if user else None,
                query=query or None,
                filters=filters,
                result_count=total,
            )
        )
        db.commit()

    return {
        "items": [serialize_book(b) for b in books],
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit if limit else 1,
    }


@router.get("/autocomplete", response_model=List[str])
def autocomplete_books(q: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    query = q.strip()
    if not query:
        return []
    term = f"%{query.lower()}%"
    titles = db.scalars(
        select(Book.title)
        .outerjoin(Book.authors)
        .where(
            Book.is_archived.is_(False),
            or_(
                func.lower(func.coalesce(Book.title, "")).like(term),
                func.lower(func.coalesce(Author.name, "")).like(term),
            ),
        )
        .distinct()
        .order_by(Book.title.asc())
        .limit(8)
    ).all()
    return list(titles)


@router.get("/categories", response_model=List[CategoryOut])
def get_book_categories(db: Session = Depends(get_db)):
    return db.scalars(
        select(Category)
        .where(Category.is_active.is_(True))
        .order_by(Category.name.asc())
    ).all()


@router.get("/filters", response_model=dict)
def get_catalog_filters(
    study_program_id: int | None = Query(default=None),
    category_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
):
    base_filters = [Book.is_archived.is_(False)]

    def _program_ids(extra=None):
        stmt = select(Book.study_program_id).where(*base_filters, Book.study_program_id.is_not(None))
        for cond in (extra or []):
            stmt = stmt.where(cond)
        return stmt.distinct()

    def _category_ids(extra=None):
        stmt = select(Book.category_id).where(*base_filters, Book.category_id.is_not(None))
        for cond in (extra or []):
            stmt = stmt.where(cond)
        return stmt.distinct()

    programs = db.scalars(
        select(StudyProgram)
        .where(StudyProgram.is_active.is_(True), StudyProgram.id.in_(_program_ids([Book.category_id == category_id] if category_id else [])))
        .order_by(StudyProgram.name.asc(), StudyProgram.degree.asc(), StudyProgram.code.asc())
    ).all()
    categories = db.scalars(
        select(Category)
        .where(Category.is_active.is_(True), Category.id.in_(_category_ids([Book.study_program_id == study_program_id] if study_program_id else [])))
        .order_by(Category.name.asc())
    ).all()

    years_stmt = select(Book.publication_year).where(*base_filters, Book.publication_year.is_not(None))
    if study_program_id:
        years_stmt = years_stmt.where(Book.study_program_id == study_program_id)
    if category_id:
        years_stmt = years_stmt.where(Book.category_id == category_id)
    years = db.scalars(years_stmt.distinct().order_by(Book.publication_year.desc())).all()

    return {
        "study_programs": [
            {"id": program.id, "name": program.name, "degree": program.degree, "code": program.code}
            for program in programs
        ],
        "categories": [
            {"id": category.id, "name": category.name} for category in categories
        ],
        "publication_years": [int(year) for year in years],
        "availability": [
            {"value": "available", "label": "Tersedia di Rak"},
            {"value": "limited", "label": "Stok Terbatas"},
            {"value": "unavailable", "label": "Sedang Dipinjam Semua"},
        ],
    }


@router.post("/{book_id}/cover-upload", response_model=BookOut)
async def upload_book_cover(
    book_id: int,
    request: Request,
    file: UploadFile = File(...),
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    book = _book_or_404(db, book_id)
    content = await file.read()
    if not content:
        raise HTTPException(400, "File sampul kosong")
    if len(content) > COVER_MAX_BYTES:
        raise HTTPException(413, "Ukuran sampul melebihi batas 2 MB")

    sniffed = _sniff_cover(content)
    declared = (file.content_type or "").split(";")[0].strip().lower()
    if sniffed not in COVER_TYPES:
        raise HTTPException(415, "Format sampul harus JPG, PNG, atau WebP")
    if declared and declared != sniffed:
        raise HTTPException(415, "Tipe file sampul tidak sesuai isi file")

    ext = COVER_TYPES[sniffed]
    COVER_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"book-{book.id}-{uuid4().hex}{ext}"
    path = COVER_DIR / filename
    path.write_bytes(content)

    # remove old local cover file if any
    old = (book.cover_image or "")
    old_name = old.rsplit("/", 1)[-1] if "/books/covers/" in old else ""
    if old_name:
        old_path = (COVER_DIR / old_name).resolve()
        if old_path.parent == COVER_DIR.resolve() and old_path.is_file():
            old_path.unlink()

    book.cover_image = f"/api/v1/books/covers/{filename}"
    audit(db, user, "UPLOAD_BOOK_COVER", "books", book.id, {"cover_image": book.cover_image}, request)
    db.commit()
    db.refresh(book)
    return serialize_book(book)


@router.get("/covers/{filename}")
def get_book_cover(filename: str):
    safe = Path(filename).name
    for directory in (COVER_DIR, DEFAULT_COVER_DIR, BUNDLED_COVER_DIR):
        root = directory.resolve()
        candidate = (root / safe).resolve()
        if candidate.parent == root and candidate.is_file():
            return FileResponse(candidate, media_type=_cover_media_type(candidate))
    raise HTTPException(404, "Sampul tidak ditemukan")


@router.get("/{book_id}", response_model=BookOut)
def get_book_detail(book_id: int, db: Session = Depends(get_db)):
    return serialize_book(_book_or_404(db, book_id))


@router.get("/{book_id}/copies", response_model=List[BookCopyOut])
def get_book_copies(book_id: int, db: Session = Depends(get_db)):
    book = _book_or_404(db, book_id)
    return book.copies


@router.post(
    "/{book_id}/copies",
    response_model=BookCopyOut,
    status_code=status.HTTP_201_CREATED,
)
def create_book_copy(
    book_id: int,
    body: BookCopyCreate,
    request: Request,
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    book = _book_or_404(db, book_id)
    copy = BookCopy(book_id=book.id, **body.model_dump())
    db.add(copy)
    db.flush()
    audit(db, user, "CREATE_BOOK_COPY", "book_copies", copy.id, body.model_dump(), request)
    db.commit()
    db.refresh(copy)
    return copy


@router.put("/{book_id}/copies/{copy_id}", response_model=BookCopyOut)
def update_book_copy(
    book_id: int,
    copy_id: int,
    body: BookCopyUpdate,
    request: Request,
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    book = _book_or_404(db, book_id)
    copy = db.get(BookCopy, copy_id)
    if not copy or copy.book_id != book.id:
        raise HTTPException(404, "Eksemplar tidak ditemukan")

    data = body.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(copy, key, value)
    audit(db, user, "UPDATE_BOOK_COPY", "book_copies", copy.id, data, request)
    db.commit()
    db.refresh(copy)
    return copy


@router.delete("/{book_id}/copies/{copy_id}", status_code=status.HTTP_204_NO_CONTENT)
def withdraw_book_copy(
    book_id: int,
    copy_id: int,
    request: Request,
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    book = _book_or_404(db, book_id)
    copy = db.get(BookCopy, copy_id)
    if not copy or copy.book_id != book.id:
        raise HTTPException(404, "Eksemplar tidak ditemukan")
    if copy.availability_status == "withdrawn":
        raise HTTPException(409, "Eksemplar sudah diarsipkan")

    copy.availability_status = "withdrawn"
    audit(
        db, user, "WITHDRAW_BOOK_COPY", "book_copies", copy.id,
        {"accession_number": copy.accession_number}, request,
    )
    db.commit()


@router.put("/{book_id}/cover", response_model=BookOut)
def update_book_cover(
    book_id: int,
    body: CoverUpdate,
    request: Request,
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    book = _book_or_404(db, book_id)
    book.cover_image = str(body.cover_image) if body.cover_image else None
    audit(
        db, user, "UPDATE_BOOK_COVER", "books", book.id,
        {"cover_image": book.cover_image}, request,
    )
    db.commit()
    return serialize_book(book)


@router.get("/{book_id}/related", response_model=List[BookOut])
def get_related_books(book_id: int, db: Session = Depends(get_db)):
    book = _book_or_404(db, book_id)
    if book.category_id is None:
        return []
    stmt = (
        select(Book)
        .where(
            Book.is_archived.is_(False),
            Book.id != book.id,
            Book.category_id == book.category_id,
        )
        .options(
            selectinload(Book.copies),
            selectinload(Book.authors),
            selectinload(Book.category),
        )
        .order_by(Book.id.asc())
        .limit(4)
    )
    related = db.scalars(stmt).all()
    return [serialize_book(b) for b in related]


@router.post("", response_model=BookOut, status_code=status.HTTP_201_CREATED)
def create_book(
    body: BookCreate,
    request: Request,
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    authors = _validate_book_references(
        db, body.category_id, body.study_program_id, body.author_ids
    )
    book = Book(
        title=body.title,
        isbn=body.isbn,
        publisher=body.publisher,
        publication_year=body.publication_year,
        category_id=body.category_id,
        study_program_id=body.study_program_id,
        shelf_location=body.shelf_location,
        description=body.description,
        keywords=body.keywords,
        cover_image=str(body.cover_image) if body.cover_image else None,
        authors=authors or [],
    )
    db.add(book)
    db.flush()
    audit(
        db, user, "CREATE_BOOK", "books", book.id,
        body.model_dump(mode="json"), request,
    )
    db.commit()
    db.refresh(book)
    return serialize_book(book)


@router.put("/{book_id}", response_model=BookOut)
def update_book(
    book_id: int,
    body: BookUpdate,
    request: Request,
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    book = _book_or_404(db, book_id)

    data = body.model_dump(exclude_unset=True)
    author_ids = data.pop("author_ids", None)
    if author_ids is not None:
        book.authors = _validate_book_references(db, None, None, author_ids) or []
    _validate_book_references(
        db, data.get("category_id"), data.get("study_program_id"), None
    )

    for k, v in data.items():
        if k == "cover_image":
            v = str(v) if v else None
        setattr(book, k, v)

    audit(
        db, user, "UPDATE_BOOK", "books", book.id,
        body.model_dump(exclude_unset=True, mode="json"), request,
    )
    db.commit()
    db.refresh(book)
    db.expire(book, ["category", "study_program"])
    return serialize_book(book)


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_book(
    book_id: int,
    request: Request,
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    book = _book_or_404(db, book_id)

    book.is_archived = True
    book.archived_at = datetime.utcnow()
    audit(db, user, "ARCHIVE_BOOK", "books", book.id, {"title": book.title}, request)
    db.commit()
