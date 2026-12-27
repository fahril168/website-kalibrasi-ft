from fastapi import HTTPException


def require_circulation_features() -> None:
    raise HTTPException(
        status_code=410,
        detail="Fitur peminjaman dan konsultasi masih dalam tahap pengembangan",
    )
