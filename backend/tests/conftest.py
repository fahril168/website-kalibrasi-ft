from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db

TEST_DB_NAME = "kalibrasi_ft_test"


@pytest.fixture(scope="session")
def test_database_url() -> str:
    url = make_url(settings.test_database_url or settings.database_url)
    if url.drivername != "mysql+pymysql" or url.database != TEST_DB_NAME:
        pytest.fail(
            "Tes hanya boleh memakai database MySQL kalibrasi_ft_test "
            "(atur TEST_DATABASE_URL).",
            pytrace=False,
        )
    server_engine = create_engine(url.set(database=None))
    try:
        with server_engine.begin() as connection:
            connection.execute(
                text(
                    f"CREATE DATABASE IF NOT EXISTS `{TEST_DB_NAME}` "
                    "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
                )
            )
    finally:
        server_engine.dispose()
    return url.render_as_string(hide_password=False)


@pytest.fixture(scope="session")
def test_engine(test_database_url: str):
    engine = create_engine(test_database_url, pool_pre_ping=True)
    alembic_config = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    with engine.connect() as connection:
        alembic_config.attributes["connection"] = connection
        command.upgrade(alembic_config, "head")
    yield engine
    engine.dispose()


@pytest.fixture
def db_session(test_engine):
    connection = test_engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection)
    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


@pytest.fixture
def client(db_session):
    from app.main import app

    def override_get_db():
        with Session(db_session.connection()) as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()


@pytest.fixture
def circulation_client(client):
    from app.core.features import require_circulation_features
    from app.main import app

    app.dependency_overrides[require_circulation_features] = lambda: None
    yield client
    app.dependency_overrides.pop(require_circulation_features, None)


@pytest.fixture(autouse=True)
def clear_login_failures():
    from app.routers import auth

    auth.failures.clear()
    yield
    auth.failures.clear()


@pytest.fixture
def make_user(db_session):
    from app.core.security import hasher
    from app.models import Role, User

    def _make_user(
        *,
        email: str,
        password: str,
        role_name: str = "mahasiswa",
        name: str | None = None,
        student_number: str | None = None,
        is_active: bool = True,
    ) -> User:
        role = db_session.scalar(select(Role).where(Role.name == role_name))
        if role is None:
            role = Role(name=role_name)
            db_session.add(role)
            db_session.flush()
        user = User(
            name=name or role_name.title(),
            email=email,
            password_hash=hasher.hash(password),
            student_number=student_number,
            role_id=role.id,
            is_active=is_active,
            token_version=0,
        )
        db_session.add(user)
        db_session.commit()
        return user

    return _make_user
