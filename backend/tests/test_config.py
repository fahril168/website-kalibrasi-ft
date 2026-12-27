from pathlib import Path

import pytest
from pydantic import ValidationError

from app.core.config import Settings

DATABASE_URL = "mysql+pymysql://root@localhost:3306/kalibrasi_ft?charset=utf8mb4"


def test_secret_key_kurang_dari_32_ditolak() -> None:
    with pytest.raises(ValidationError):
        Settings(database_url=DATABASE_URL, secret_key="a" * 31, _env_file=None)


def test_secret_key_32_karakter_diterima() -> None:
    settings = Settings(database_url=DATABASE_URL, secret_key="a" * 32, _env_file=None)
    assert settings.secret_key == "a" * 32


@pytest.mark.parametrize(
    "value",
    [
        "ganti-dengan-teks-acak-minimal-32-karakter",
        "changeme",
        "change-me-change-me-change-me-change-me",
        "your-secret-key-your-secret-key-your-secret",
        "placeholder-placeholder-placeholder-1234",
    ],
)
def test_secret_key_nilai_contoh_ditolak(value: str) -> None:
    with pytest.raises(ValidationError):
        Settings(database_url=DATABASE_URL, secret_key=value, _env_file=None)


def test_env_example_tidak_bisa_dipakai_langsung() -> None:
    env_file = Path(__file__).resolve().parents[1] / ".env.example"
    with pytest.raises(ValidationError):
        Settings(_env_file=env_file)
