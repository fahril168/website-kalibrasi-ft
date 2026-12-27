from datetime import datetime, timedelta
from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import and_, case, func, or_, select
from sqlalchemy.orm import Session

from ..core.database import get_db
from ..core.features import require_circulation_features
from ..core.security import require_role
from ..models import (
    AccessLog, Book, BookCopy, Category, Clearance, DigitalCollection, Loan,
    Repository, SearchLog, SatisfactionRating, StudyProgram, User, VisitorCount,
)

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


class VisitorInput(BaseModel):
    date: str
    count: int = Field(ge=0)


class SatisfactionInput(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str | None = None
    source_type: str
    source_id: int


def period(start: str | None, end: str | None):
    now = datetime.now()
    begin = datetime.fromisoformat(start) if start else now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    finish = datetime.fromisoformat(end) if end else now
    return begin, finish


def aggregate(
    db: Session,
    start: str | None = None,
    end: str | None = None,
    study_program_id: int | None = None,
):
    begin, finish = period(start, end)
    loan_query = select(func.count(Loan.id)).where(Loan.requested_at.between(begin, finish))
    if study_program_id:
        loan_query = loan_query.join(User, Loan.user_id == User.id).where(
            User.study_program_id == study_program_id
        )
    loans = db.scalar(loan_query) or 0
    books = db.scalar(select(func.count(Book.id)).where(Book.is_archived.is_(False))) or 0
    available = db.scalar(select(func.count(BookCopy.id)).where(BookCopy.availability_status == "available")) or 0
    digital_access = db.scalar(
        select(func.count(AccessLog.id)).where(
            AccessLog.resource_type.in_(["digital_collection", "repository"]),
            AccessLog.outcome == "allowed",
            AccessLog.created_at.between(begin, finish),
        )
    ) or 0
    clearance_query = select(func.count(Clearance.id)).where(Clearance.created_at.between(begin, finish))
    clearances = db.scalar(clearance_query) or 0
    visitors = db.scalar(select(func.coalesce(func.sum(VisitorCount.count), 0)).where(
        VisitorCount.visit_date.between(begin, finish)
    )) or 0
    satisfaction = db.scalar(select(func.avg(SatisfactionRating.rating)).where(
        SatisfactionRating.created_at.between(begin, finish)
    ))
    return {
        "period": {"start": begin.isoformat(), "end": finish.isoformat()},
        "visitors": int(visitors),
        "loans": int(loans),
        "books": int(books),
        "available_copies": int(available),
        "digital_access": int(digital_access),
        "clearances": int(clearances),
        "satisfaction": round(float(satisfaction), 2) if satisfaction is not None else None,
    }


@router.get("/summary")
def summary(start: str | None = None, end: str | None = None, study_program_id: int | None = None,
            db: Session = Depends(get_db), user: User = Depends(require_role("admin", "pustakawan", "pimpinan"))):
    return aggregate(db, start, end, study_program_id)


@router.get("/loans", dependencies=[Depends(require_circulation_features)])
def loan_stats(start: str | None = None, end: str | None = None, db: Session = Depends(get_db),
               user: User = Depends(require_role("admin", "pustakawan", "pimpinan"))):
    begin, finish = period(start, end)
    rows = db.execute(
        select(Loan.status, func.count(Loan.id))
        .where(Loan.requested_at.between(begin, finish))
        .group_by(Loan.status)
    ).all()
    by_program = db.execute(
        select(
            StudyProgram.name,
            StudyProgram.degree,
            func.count(Loan.id),
            func.sum(case((Loan.status == "Overdue", 1), else_=0)),
        )
        .select_from(StudyProgram)
        .join(User, User.study_program_id == StudyProgram.id)
        .join(Loan, Loan.user_id == User.id)
        .where(Loan.requested_at.between(begin, finish))
        .group_by(StudyProgram.id)
        .order_by(func.count(Loan.id).desc(), StudyProgram.name, StudyProgram.degree)
    ).all()
    loans = db.execute(
        select(Loan.requested_at, Loan.due_date, Loan.returned_at, Loan.status)
        .where(Loan.requested_at.between(begin, finish))
    ).all()
    today = datetime.now()
    late_patterns = {"1-3": 0, "4-7": 0, ">7": 0}
    trend_counts = {}
    for requested_at, due_date, returned_at, status in loans:
        date_key = requested_at.date().isoformat()
        trend_counts[date_key] = trend_counts.get(date_key, 0) + 1
        if not due_date or status not in ("Overdue", "Returned"):
            continue
        days_late = (returned_at or today) - due_date
        if days_late.total_seconds() <= 0:
            continue
        whole_days = max(1, days_late.days)
        band = "1-3" if whole_days <= 3 else "4-7" if whole_days <= 7 else ">7"
        late_patterns[band] += 1
    status_counts = {status: count for status, count in rows}
    return {
        "items": [{"status": status, "count": count} for status, count in rows],
        "total": sum(status_counts.values()),
        "active": sum(status_counts.get(status, 0) for status in ("Approved", "Ready for Pickup", "Borrowed", "Overdue")),
        "returned": status_counts.get("Returned", 0),
        "overdue": status_counts.get("Overdue", 0),
        "by_program": [
            {"study_program": f"{name} ({degree})" if degree else name, "count": count, "overdue": overdue or 0}
            for name, degree, count, overdue in by_program
        ],
        "late_patterns": [{"range": key, "count": count} for key, count in late_patterns.items()],
        "trend": [{"date": date, "count": count} for date, count in sorted(trend_counts.items())],
    }


@router.get("/collections")
def collection_stats(db: Session = Depends(get_db), user: User = Depends(require_role("admin", "pustakawan", "pimpinan"))):
    by_program = db.execute(
        select(StudyProgram.name, StudyProgram.degree, func.count(func.distinct(Book.id)))
        .select_from(StudyProgram)
        .join(Book, Book.study_program_id == StudyProgram.id, isouter=True)
        .where(StudyProgram.is_active.is_(True), or_(Book.id.is_(None), Book.is_archived.is_(False)))
        .group_by(StudyProgram.id)
        .order_by(StudyProgram.name, StudyProgram.degree)
    ).all()
    by_category = db.execute(
        select(Category.name, func.count(Book.id))
        .select_from(Category)
        .join(Book, Book.category_id == Category.id, isouter=True)
        .where(Category.is_active.is_(True), or_(Book.id.is_(None), Book.is_archived.is_(False)))
        .group_by(Category.id)
        .order_by(func.count(Book.id).desc(), Category.name)
    ).all()
    total_titles = db.scalar(select(func.count(Book.id)).where(Book.is_archived.is_(False))) or 0
    total_copies = db.scalar(
        select(func.count(BookCopy.id))
        .join(Book, BookCopy.book_id == Book.id)
        .where(Book.is_archived.is_(False))
    ) or 0
    available_copies = db.scalar(
        select(func.count(BookCopy.id))
        .join(Book, BookCopy.book_id == Book.id)
        .where(Book.is_archived.is_(False), BookCopy.availability_status == "available")
    ) or 0
    digital_documents = db.scalar(
        select(func.count(DigitalCollection.id)).where(DigitalCollection.is_archived.is_(False))
    ) or 0
    repository_documents = db.scalar(
        select(func.count(Repository.id)).where(Repository.is_archived.is_(False))
    ) or 0
    return {
        "items": [
            {"study_program": f"{name} ({degree})" if degree else name, "count": count}
            for name, degree, count in by_program
        ],
        "by_category": [{"category": name, "count": count} for name, count in by_category],
        "totals": {
            "titles": int(total_titles),
            "copies": int(total_copies),
            "available_copies": int(available_copies),
            "digital_documents": int(digital_documents),
            "repository_documents": int(repository_documents),
        },
    }


@router.get("/digital")
def digital_stats(start: str | None = None, end: str | None = None, db: Session = Depends(get_db),
                  user: User = Depends(require_role("admin", "pustakawan", "pimpinan"))):
    begin, finish = period(start, end)
    allowed_access = and_(
        AccessLog.resource_type.in_(["digital_collection", "repository"]),
        AccessLog.outcome == "allowed",
        AccessLog.created_at.between(begin, finish),
    )
    rows = db.execute(
        select(func.date(AccessLog.created_at), func.count(AccessLog.id))
        .where(allowed_access)
        .group_by(func.date(AccessLog.created_at))
        .order_by(func.date(AccessLog.created_at))
    ).all()
    action_counts = db.execute(
        select(AccessLog.action, func.count(AccessLog.id))
        .where(allowed_access)
        .group_by(AccessLog.action)
    ).all()
    by_type = {}
    for model in (DigitalCollection, Repository):
        types = db.execute(
            select(model.document_type, func.count(model.id))
            .where(model.is_archived.is_(False))
            .group_by(model.document_type)
        ).all()
        for document_type, count in types:
            by_type[document_type or "Tidak dikategorikan"] = by_type.get(document_type or "Tidak dikategorikan", 0) + count
    top_digital = db.execute(
        select(DigitalCollection.title, DigitalCollection.document_type, func.count(AccessLog.id))
        .join(
            AccessLog,
            and_(
                AccessLog.resource_type == "digital_collection",
                AccessLog.resource_id == DigitalCollection.id,
            ),
        )
        .where(DigitalCollection.is_archived.is_(False), allowed_access)
        .group_by(DigitalCollection.id)
        .order_by(func.count(AccessLog.id).desc())
        .limit(10)
    ).all()
    top_repository = db.execute(
        select(Repository.title, Repository.document_type, func.count(AccessLog.id))
        .join(
            AccessLog,
            and_(AccessLog.resource_type == "repository", AccessLog.resource_id == Repository.id),
        )
        .where(Repository.is_archived.is_(False), allowed_access)
        .group_by(Repository.id)
        .order_by(func.count(AccessLog.id).desc())
        .limit(10)
    ).all()
    top_documents = sorted(
        [
            {"title": title, "document_type": document_type, "count": count}
            for title, document_type, count in [*top_digital, *top_repository]
        ],
        key=lambda item: item["count"],
        reverse=True,
    )[:10]
    actions = dict(action_counts)
    digital_documents = db.scalar(
        select(func.count(DigitalCollection.id)).where(DigitalCollection.is_archived.is_(False))
    ) or 0
    repository_documents = db.scalar(
        select(func.count(Repository.id)).where(Repository.is_archived.is_(False))
    ) or 0
    return {
        "items": [{"date": str(date), "count": count} for date, count in rows],
        "metrics": {
            "digital_documents": int(digital_documents),
            "repository_documents": int(repository_documents),
            "views": int(actions.get("METADATA_VIEW", 0) + actions.get("PREVIEW", 0)),
            "downloads": int(actions.get("DOWNLOAD", 0)),
        },
        "by_type": [{"document_type": key, "count": value} for key, value in by_type.items()],
        "top_documents": top_documents,
    }


@router.get("/clearances")
def clearance_stats(db: Session = Depends(get_db), user: User = Depends(require_role("admin", "pustakawan", "pimpinan"))):
    rows = db.execute(select(Clearance.status, func.count(Clearance.id)).group_by(Clearance.status)).all()
    clearances = db.execute(
        select(
            Clearance.status,
            Clearance.created_at,
            Clearance.submitted_at,
            Clearance.issued_at,
            StudyProgram.name,
            StudyProgram.degree,
        )
        .join(User, Clearance.user_id == User.id)
        .join(StudyProgram, User.study_program_id == StudyProgram.id, isouter=True)
    ).all()
    by_program = {}
    completed_days = []
    for status, created_at, submitted_at, issued_at, program_name, degree in clearances:
        program = f"{program_name} ({degree})" if program_name and degree else program_name or "Belum ditentukan"
        stats = by_program.setdefault(
            program,
            {"total": 0, "issued": 0, "revision_required": 0, "pending": 0, "processing_days": []},
        )
        stats["total"] += 1
        if status == "Issued":
            stats["issued"] += 1
        if status == "Revision Required":
            stats["revision_required"] += 1
        if status in ("Submitted", "Under Verification"):
            stats["pending"] += 1
        if status == "Issued" and issued_at:
            start_at = submitted_at or created_at
            duration = (issued_at - start_at).total_seconds() / 86400
            if duration >= 0:
                completed_days.append(duration)
                stats["processing_days"].append(duration)
    total = sum(count for _, count in rows)
    status_counts = {status: count for status, count in rows}
    issued = status_counts.get("Issued", 0)
    return {
        "items": [{"status": status, "count": count} for status, count in rows],
        "total": total,
        "issued": issued,
        "pending": status_counts.get("Submitted", 0) + status_counts.get("Under Verification", 0),
        "revision_required": status_counts.get("Revision Required", 0),
        "success_rate": round(issued / total * 100, 1) if total else None,
        "average_processing_days": round(sum(completed_days) / len(completed_days), 1) if completed_days else None,
        "by_program": [
            {
                "study_program": program,
                **{key: value for key, value in stats.items() if key != "processing_days"},
                "average_processing_days": (
                    round(sum(stats["processing_days"]) / len(stats["processing_days"]), 1)
                    if stats["processing_days"] else None
                ),
            }
            for program, stats in sorted(by_program.items(), key=lambda item: item[0])
        ],
    }


@router.get("/satisfaction")
def satisfaction_stats(
    start: str | None = None,
    end: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("admin", "pimpinan")),
):
    begin, finish = period(start, end)
    filters = SatisfactionRating.created_at.between(begin, finish)
    summary = db.execute(
        select(
            func.count(SatisfactionRating.id),
            func.avg(SatisfactionRating.rating),
            func.sum(case((SatisfactionRating.rating >= 4, 1), else_=0)),
        ).where(filters)
    ).one()
    by_service = db.execute(
        select(
            SatisfactionRating.source_type,
            func.count(SatisfactionRating.id),
            func.avg(SatisfactionRating.rating),
        )
        .where(filters)
        .group_by(SatisfactionRating.source_type)
        .order_by(SatisfactionRating.source_type)
    ).all()
    distribution = db.execute(
        select(SatisfactionRating.rating, func.count(SatisfactionRating.id))
        .where(filters)
        .group_by(SatisfactionRating.rating)
        .order_by(SatisfactionRating.rating)
    ).all()
    recent = db.execute(
        select(SatisfactionRating.rating, SatisfactionRating.source_type, SatisfactionRating.comment, SatisfactionRating.created_at)
        .where(filters, SatisfactionRating.comment.is_not(None), func.trim(SatisfactionRating.comment) != "")
        .order_by(SatisfactionRating.created_at.desc())
        .limit(10)
    ).all()
    count, average, positive = summary
    return {
        "average": round(float(average), 2) if average is not None else None,
        "respondents": int(count or 0),
        "positive_percent": round(float(positive or 0) / count * 100, 1) if count else None,
        "by_service": [
            {"source_type": source_type, "count": count, "average": round(float(avg), 2)}
            for source_type, count, avg in by_service
        ],
        "rating_distribution": [{"rating": rating, "count": count} for rating, count in distribution],
        "recent_feedback": [
            {"rating": rating, "source_type": source_type, "comment": comment, "created_at": created_at.isoformat()}
            for rating, source_type, comment, created_at in recent
        ],
    }


@router.get("/popular-searches")
def popular_searches(db: Session = Depends(get_db), user: User = Depends(require_role("admin", "pustakawan", "pimpinan"))):
    rows = db.execute(select(SearchLog.query, func.count(SearchLog.id)).where(SearchLog.query.is_not(None)).group_by(SearchLog.query).order_by(func.count(SearchLog.id).desc()).limit(10)).all()
    return {"items": [{"query": query or "", "count": count} for query, count in rows]}


@router.post("/visitors")
def record_visitors(body: VisitorInput, db: Session = Depends(get_db), user: User = Depends(require_role("pustakawan", "admin"))):
    day = datetime.fromisoformat(body.date)
    item = db.scalar(select(VisitorCount).where(VisitorCount.visit_date == day))
    if item:
        item.count = body.count
    else:
        item = VisitorCount(visit_date=day, count=body.count, recorded_by=user.id)
        db.add(item)
    db.commit()
    return {"date": day.date().isoformat(), "count": body.count}


@router.post("/satisfaction")
def rate(body: SatisfactionInput, db: Session = Depends(get_db), user: User = Depends(require_role("mahasiswa"))):
    item = SatisfactionRating(user_id=user.id, rating=body.rating, comment=body.comment,
                              source_type=body.source_type, source_id=body.source_id)
    db.add(item)
    db.commit()
    return {"ok": True}


@router.get("/export")
def export(format: str = Query("xlsx"), start: str | None = None, end: str | None = None,
           db: Session = Depends(get_db), user: User = Depends(require_role("admin", "pustakawan", "pimpinan"))):
    data = aggregate(db, start, end)
    if format == "xlsx":
        try:
            from openpyxl import Workbook
        except ModuleNotFoundError as exc:
            raise HTTPException(503, "Dependensi export XLSX belum terpasang") from exc
        wb = Workbook()
        ws = wb.active
        ws.title = "Ringkasan"
        ws.append(["Indicator", "Value"])
        for key, value in data.items():
            if key != "period":
                ws.append([key, value])
        output = BytesIO()
        wb.save(output)
        output.seek(0)
        return StreamingResponse(output, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                                  headers={"Content-Disposition": "attachment; filename=laporan.xlsx"})
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.pdfgen import canvas
    except ModuleNotFoundError as exc:
        raise HTTPException(503, "Dependensi export PDF belum terpasang") from exc
    output = BytesIO()
    pdf = canvas.Canvas(output, pagesize=A4)
    y = 800
    pdf.drawString(50, y, "Laporan Perpustakaan")
    y -= 30
    for key, value in data.items():
        if key != "period":
            pdf.drawString(50, y, f"{key}: {value}")
            y -= 20
    pdf.save()
    output.seek(0)
    return StreamingResponse(output, media_type="application/pdf",
                             headers={"Content-Disposition": "attachment; filename=laporan.pdf"})
