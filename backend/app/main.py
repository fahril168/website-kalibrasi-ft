import re
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from .core.config import settings
from .routers import (
    auth,
    book_copies,
    books,
    categories,
    catalog_metadata,
    clearances,
    dashboard,
    admin,
    consultations,
    digital_collections,
    loans,
    notifications,
    portal,
    repositories,
    returns,
)

app = FastAPI(title="KALIBRASI FT API")
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in settings.cors_origin.split(",") if o.strip()],
                   allow_methods=["*"], allow_headers=["*"], expose_headers=["X-Letter-Number"])


@app.middleware("http")
async def limit_document_upload_size(request: Request, call_next):
    is_document_upload = (
        request.method == "POST"
        and re.fullmatch(
            r"/api/v1/(digital-collections|repositories)/\d+/file",
            request.url.path,
        )
    )
    content_length = request.headers.get("content-length")
    if is_document_upload and content_length:
        try:
            request_size = int(content_length)
        except ValueError:
            return JSONResponse(
                status_code=400,
                content={"detail": "Header ukuran unggahan tidak valid"},
            )
        if request_size > settings.max_document_size_bytes + 1024 * 1024:
            return JSONResponse(
                status_code=413,
                content={"detail": "Ukuran PDF melebihi batas 50 MB"},
            )
    return await call_next(request)


app.include_router(auth.router, prefix="/api/v1")
app.include_router(portal.router, prefix="/api/v1")
app.include_router(books.router, prefix="/api/v1")
app.include_router(categories.router, prefix="/api/v1")
app.include_router(book_copies.router, prefix="/api/v1")
app.include_router(catalog_metadata.router, prefix="/api/v1")
app.include_router(digital_collections.router, prefix="/api/v1")
app.include_router(repositories.router, prefix="/api/v1")
app.include_router(loans.router, prefix="/api/v1")
app.include_router(returns.router, prefix="/api/v1")
app.include_router(clearances.router, prefix="/api/v1")
app.include_router(consultations.router, prefix="/api/v1")
app.include_router(notifications.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
app.include_router(dashboard.router, prefix="/api/v1")
