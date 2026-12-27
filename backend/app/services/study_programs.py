from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import StudyProgram


def resolve_by_student_number(db: Session, student_number: str | None) -> StudyProgram | None:
    nim = (student_number or "").strip().upper()
    if not nim:
        return None
    programs = db.scalars(
        select(StudyProgram).where(StudyProgram.is_active.is_(True), StudyProgram.code.is_not(None))
    ).all()
    matches = [p for p in programs if p.code and nim.startswith(p.code.strip().upper())]
    if not matches:
        return None
    return max(matches, key=lambda p: len(p.code.strip()))
