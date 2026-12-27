from fastapi import APIRouter, Depends, Query
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session, selectinload

from ..core.database import get_db
from ..models import (
    Book,
    BookCopy,
    Category,
    DigitalCollection,
    Repository,
    SatisfactionRating,
    Setting,
    StudyProgram,
)
from .books import serialize_book
from .digital_collections import _out as digital_collection_out
from .repositories import _out as repository_out

router = APIRouter(prefix="/public", tags=["public portal"])


@router.get("/categories")
def public_categories(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(Category).where(Category.is_active.is_(True))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    categories = db.scalars(
        stmt.order_by(Category.name.asc())
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    return {
        "items": [
            {"id": category.id, "name": category.name, "description": category.description}
            for category in categories
        ],
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit,
    }


@router.get("/stats")
def public_stats(db: Session = Depends(get_db)):
    active_books = select(Book.id).where(Book.is_archived.is_(False))
    physical_books = db.scalar(select(func.count()).select_from(active_books.subquery())) or 0

    copies = select(BookCopy.id).join(Book, BookCopy.book_id == Book.id).where(Book.is_archived.is_(False))
    total_copies = db.scalar(select(func.count()).select_from(copies.subquery())) or 0
    available_copies = (
        db.scalar(select(func.count()).select_from(
            copies.where(BookCopy.availability_status == "available").subquery()
        )) or 0
    )

    digital = db.scalar(
        select(func.count(DigitalCollection.id)).where(DigitalCollection.is_archived.is_(False))
    ) or 0
    repositories = db.scalar(
        select(func.count(Repository.id)).where(Repository.is_archived.is_(False))
    ) or 0
    rating = db.scalar(select(func.avg(SatisfactionRating.rating)))

    return {
        "physical_books": int(physical_books),
        "total_copies": int(total_copies),
        "available_copies": int(available_copies),
        "available_percentage": round(available_copies / total_copies * 100, 1) if total_copies else 0.0,
        "digital_collections": int(digital),
        "repositories": int(repositories),
        "satisfaction": round(float(rating) / 5 * 100, 1) if rating is not None else None,
    }


@router.get("/study-programs")
def public_study_programs(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(StudyProgram).where(StudyProgram.is_active.is_(True))
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0
    programs = db.scalars(
        stmt.order_by(
            StudyProgram.name.asc(),
            case((StudyProgram.degree == "S1", 0), else_=1),
            StudyProgram.degree.asc(),
            StudyProgram.code.asc(),
        ).offset((page - 1) * limit).limit(limit)
    ).all()

    book_counts = dict(db.execute(
        select(Book.study_program_id, func.count(Book.id))
        .where(Book.is_archived.is_(False), Book.study_program_id.is_not(None))
        .group_by(Book.study_program_id)
    ).all())
    repository_counts = dict(db.execute(
        select(Repository.study_program_id, func.count(Repository.id))
        .where(Repository.is_archived.is_(False), Repository.study_program_id.is_not(None))
        .group_by(Repository.study_program_id)
    ).all())

    return {
        "items": [
            {
                "id": item.id,
                "name": item.name,
                "degree": item.degree,
                "code": item.code,
                "book_count": int(book_counts.get(item.id, 0)),
                "repository_count": int(repository_counts.get(item.id, 0)),
            }
            for item in programs
        ],
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit,
    }


@router.get("/home", response_model=dict)
def public_home(
    latest_limit: int = Query(default=3, ge=1, le=12),
    db: Session = Depends(get_db),
):
    """Ringkasan data beranda publik dari satu endpoint tanpa autentikasi."""
    settings = {
        item.key: item.value
        for item in db.scalars(select(Setting)).all()
    }

    books = db.scalars(
        select(Book)
        .options(
            selectinload(Book.copies),
            selectinload(Book.authors),
            selectinload(Book.category),
            selectinload(Book.study_program),
        )
        .where(Book.is_archived.is_(False))
        .order_by(Book.created_at.desc(), Book.id.desc())
        .limit(latest_limit)
    ).all()

    digital = db.scalars(
        select(DigitalCollection)
        .options(selectinload(DigitalCollection.study_program))
        .where(DigitalCollection.is_archived.is_(False))
        .order_by(DigitalCollection.created_at.desc(), DigitalCollection.id.desc())
        .limit(latest_limit)
    ).all()

    repositories = db.scalars(
        select(Repository)
        .options(selectinload(Repository.study_program))
        .where(Repository.is_archived.is_(False))
        .order_by(Repository.created_at.desc(), Repository.id.desc())
        .limit(latest_limit)
    ).all()

    return {
        "stats": public_stats(db),
        "study_programs": public_study_programs(db=db, page=1, limit=12)["items"],
        "latest_books": [serialize_book(book) for book in books],
        "latest_digital_collections": [
            digital_collection_out(item, None) for item in digital
        ],
        "latest_repositories": [
            repository_out(item, None) for item in repositories
        ],
        "library_name": settings.get("library_name"),
        "faculty_name": settings.get("clearance_letter_header"),
    }
