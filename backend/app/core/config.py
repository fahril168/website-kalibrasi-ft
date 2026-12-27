import os
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

EXAMPLE_SECRET_KEYS = frozenset({
    "ganti-dengan-teks-acak-minimal-32-karakter",
    "changeme",
    "change-me",
    "change_me",
    "your-secret-key",
    "your_secret_key",
    "default-secret-key",
})

PLACEHOLDER_MARKERS = (
    "ganti-dengan",
    "change-me",
    "changeme",
    "your-secret",
    "placeholder",
    "contoh",
)

_DEFAULT_STORAGE_ROOT = (
    Path("/tmp") if os.getenv("VERCEL") else Path(__file__).resolve().parents[2]
)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[2] / ".env", extra="ignore"
    )
    database_url: str
    test_database_url: str | None = None
    secret_key: str
    cors_origin: str = "http://localhost:5173"
    seed_password: str = "password"
    document_storage_dir: Path = _DEFAULT_STORAGE_ROOT / "private_documents"
    uploads_dir: Path = _DEFAULT_STORAGE_ROOT / "uploads"
    max_document_size_bytes: int = Field(default=50 * 1024 * 1024, gt=0)

    @field_validator("secret_key")
    @classmethod
    def validate_secret_key(cls, value: str) -> str:
        if len(value) < 32:
            raise ValueError("SECRET_KEY harus minimal 32 karakter")
        normalized = value.strip().lower()
        if normalized in EXAMPLE_SECRET_KEYS or any(
            marker in normalized for marker in PLACEHOLDER_MARKERS
        ):
            raise ValueError("SECRET_KEY masih nilai contoh; ganti dengan teks acak")
        return value

settings = Settings()
