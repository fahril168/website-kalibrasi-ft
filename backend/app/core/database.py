import os
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import certifi
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from .config import settings


def prepare_database_connection(database_url: str) -> tuple[str, dict]:
    """Sesuaikan URL & SSL connect_args agar kompatibel dengan TiDB Cloud."""
    parsed = urlsplit(database_url)
    params = dict(parse_qsl(parsed.query, keep_blank_values=True))

    needs_ssl = (
        "tidbcloud.com" in (parsed.hostname or "").lower()
        or params.pop("ssl", "").lower() in ("1", "true", "yes", "required")
        or params.pop("ssl_verify_cert", "").lower() in ("1", "true", "yes")
    )
    ssl_ca = params.pop("ssl_ca", None) or os.getenv("DATABASE_SSL_CA")

    connect_args: dict = {}
    if needs_ssl or ssl_ca:
        connect_args["ssl"] = {"ca": ssl_ca or certifi.where()}

    clean_url = urlunsplit(parsed._replace(query=urlencode(params)))
    return clean_url, connect_args


_db_url, _connect_args = prepare_database_connection(settings.database_url)
engine = create_engine(
    _db_url,
    connect_args=_connect_args,
    pool_pre_ping=True,
    pool_recycle=300,
)
SessionLocal = sessionmaker(engine)

class Base(DeclarativeBase):
    pass

def get_db():
    with SessionLocal() as db:
        yield db
