"""remove book classification code

Revision ID: s3t4u5v6w7x8
Revises: r2s3t4u5v6w7
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "s3t4u5v6w7x8"
down_revision: Union[str, Sequence[str], None] = "r2s3t4u5v6w7"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_column("books", "classification_code")


def downgrade() -> None:
    op.add_column(
        "books",
        sa.Column("classification_code", sa.String(length=60), nullable=True),
    )
