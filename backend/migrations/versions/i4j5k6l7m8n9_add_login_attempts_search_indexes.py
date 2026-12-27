"""add login attempts and search indexes

Revision ID: i4j5k6l7m8n9
Revises: h3i4j5k6l7m8
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "i4j5k6l7m8n9"
down_revision: Union[str, Sequence[str], None] = "h3i4j5k6l7m8"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "login_attempts",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("key", sa.String(255), nullable=False),
        sa.Column("attempted_at", sa.DateTime(), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
    )
    op.create_index("ix_login_attempts_key", "login_attempts", ["key"])
    op.create_index("ix_login_attempts_attempted_at", "login_attempts", ["attempted_at"])
    op.create_index("ix_books_title", "books", ["title"])
    op.create_index("ix_books_publisher", "books", ["publisher"])
    op.create_index("ix_digital_collections_title", "digital_collections", ["title"])
    op.create_index("ix_repositories_title", "repositories", ["title"])


def downgrade() -> None:
    op.drop_index("ix_repositories_title", table_name="repositories")
    op.drop_index("ix_digital_collections_title", table_name="digital_collections")
    op.drop_index("ix_books_publisher", table_name="books")
    op.drop_index("ix_books_title", table_name="books")
    op.drop_table("login_attempts")
