from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from ..core.audit import audit
from ..core.database import get_db
from ..core.security import require_role
from ..models import Book, BookCopy, LoanItem, User

router = APIRouter(prefix="/book-copies", tags=["book copies"])


@router.get("", response_model=dict)
def get_book_copies(
    q: str | None = Query(default=None, max_length=255),
    book_id: int | None = None,
    availability_status: str | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    stmt = (
        select(BookCopy)
        .join(BookCopy.book)
        .options(joinedload(BookCopy.book))
        .where(Book.is_archived.is_(False))
    )
    query = q.strip() if q else ""
    if query:
        term = f"%{query}%"
        stmt = stmt.where(
            or_(
                Book.title.ilike(term),
                Book.isbn.ilike(term),
                BookCopy.accession_number.ilike(term),
            )
        )
    if book_id is not None:
        stmt = stmt.where(BookCopy.book_id == book_id)
    if availability_status:
        stmt = stmt.where(BookCopy.availability_status == availability_status)

    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0
    copies = db.scalars(
        stmt.order_by(Book.title.asc(), BookCopy.accession_number.asc())
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    return {
        "items": [
            {
                "id": copy.id,
                "book_id": copy.book_id,
                "book_title": copy.book.title,
                "accession_number": copy.accession_number,
                "condition": copy.condition,
                "availability_status": copy.availability_status,
                "rack_location": copy.rack_location,
                "acquired_at": copy.acquired_at.isoformat() if copy.acquired_at else None,
            }
            for copy in copies
        ],
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit,
    }


@router.delete("/{copy_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_book_copy(
    copy_id: int,
    request: Request,
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    copy = db.get(BookCopy, copy_id)
    if not copy:
        raise HTTPException(404, "Eksemplar tidak ditemukan")
    referenced = db.scalar(
        select(LoanItem.id).where(LoanItem.copy_id == copy_id).limit(1)
    )
    if referenced:
        raise HTTPException(409, "Eksemplar tidak dapat dihapus karena masih memiliki riwayat peminjaman")
    db.delete(copy)
    audit(
        db,
        user,
        "DELETE_BOOK_COPY",
        "book_copies",
        copy_id,
        {"accession_number": copy.accession_number},
        request,
    )
    db.commit()
