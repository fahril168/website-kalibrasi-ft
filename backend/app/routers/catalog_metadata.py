from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import case, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..core.audit import audit
from ..core.database import get_db
from ..core.security import require_role
from ..models import Author, StudyProgram, User

router = APIRouter(tags=["catalog metadata"])


class AuthorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class AuthorCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Nama penulis tidak boleh kosong")
        return value


class AuthorSearchOut(BaseModel):
    items: list[AuthorOut]
    total: int
    page: int
    limit: int
    pages: int


class StudyProgramOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    degree: str | None = None


@router.get("/authors", response_model=list[AuthorOut])
def get_authors(db: Session = Depends(get_db)):
    return db.scalars(select(Author).order_by(Author.name.asc())).all()


@router.get("/authors/search", response_model=AuthorSearchOut)
def search_authors(
    q: str = Query(min_length=2, max_length=150),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    term = q.strip().lower()
    if len(term) < 2:
        raise HTTPException(422, "Masukkan minimal 2 karakter untuk mencari penulis")

    stmt = select(Author).where(func.lower(Author.name).like(f"%{term}%"))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    authors = db.scalars(
        stmt.order_by(func.lower(Author.name).asc(), Author.id.asc())
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    return {
        "items": [{"id": author.id, "name": author.name} for author in authors],
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit,
    }


@router.post("/authors", response_model=AuthorOut, status_code=status.HTTP_201_CREATED)
def create_author(
    body: AuthorCreate,
    request: Request,
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    existing = db.scalar(
        select(Author).where(func.lower(Author.name) == body.name.lower())
    )
    if existing:
        raise HTTPException(status.HTTP_409_CONFLICT, "Penulis sudah terdaftar")

    author = Author(name=body.name)
    db.add(author)
    try:
        db.flush()
        audit(
            db, user, "CREATE_AUTHOR", "authors", author.id,
            {"name": author.name}, request,
        )
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Penulis sudah terdaftar") from exc

    db.refresh(author)
    return author


@router.get("/study-programs", response_model=list[StudyProgramOut])
def get_study_programs(db: Session = Depends(get_db)):
    return db.scalars(
        select(StudyProgram)
        .where(StudyProgram.is_active.is_(True))
        .order_by(
            StudyProgram.name.asc(),
            case((StudyProgram.degree == "S1", 0), else_=1),
            StudyProgram.degree.asc(),
        )
    ).all()
