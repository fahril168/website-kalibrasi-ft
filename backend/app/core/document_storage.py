import re
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from .config import settings

PDF_SIGNATURE = b"%PDF-"
CHUNK_SIZE = 64 * 1024


def document_path(file_key: str | None) -> Path | None:
    if file_key is None:
        return None
    if not re.fullmatch(r"[0-9a-f]{32}", file_key):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Dokumen tidak ditemukan")
    return settings.document_storage_dir / f"{file_key}.pdf"


def sanitized_filename(filename: str | None) -> str:
    basename = (filename or "dokumen.pdf").replace("\\", "/").rsplit("/", 1)[-1]
    safe_name = re.sub(r"[^A-Za-z0-9._ -]", "_", basename).strip(" .")
    if not safe_name or not safe_name.lower().endswith(".pdf"):
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "Nama berkas harus berakhiran .pdf")
    return safe_name[:255]


async def store_pdf(upload: UploadFile) -> tuple[str, str, int]:
    temp_path: Path | None = None
    try:
        if (
            upload.size is not None
            and upload.size > settings.max_document_size_bytes
        ):
            raise HTTPException(
                status.HTTP_413_CONTENT_TOO_LARGE,
                "Ukuran PDF melebihi batas 50 MB",
            )
        if upload.content_type != "application/pdf":
            raise HTTPException(
                status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                "Tipe berkas harus application/pdf",
            )
        filename = sanitized_filename(upload.filename)
        storage_dir = settings.document_storage_dir
        storage_dir.mkdir(parents=True, exist_ok=True)
        file_key = uuid.uuid4().hex
        temp_path = storage_dir / f"{file_key}.tmp"
        size = 0
        signature = bytearray()

        with temp_path.open("xb") as target:
            while chunk := await upload.read(CHUNK_SIZE):
                size += len(chunk)
                if size > settings.max_document_size_bytes:
                    raise HTTPException(
                        status.HTTP_413_CONTENT_TOO_LARGE,
                        "Ukuran PDF melebihi batas 50 MB",
                    )
                if len(signature) < len(PDF_SIGNATURE):
                    signature.extend(chunk[: len(PDF_SIGNATURE) - len(signature)])
                target.write(chunk)

        if not bytes(signature).startswith(PDF_SIGNATURE):
            raise HTTPException(
                status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                "Isi berkas bukan dokumen PDF yang valid",
            )

        temp_path.replace(storage_dir / f"{file_key}.pdf")
        return file_key, filename, size
    finally:
        if temp_path is not None:
            temp_path.unlink(missing_ok=True)
        await upload.close()


def delete_pdf(file_key: str | None) -> None:
    path = document_path(file_key)
    if path is not None:
        path.unlink(missing_ok=True)
