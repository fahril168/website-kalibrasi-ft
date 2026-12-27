"""add copy rack and acquisition

Revision ID: n9o0p1q2r3s4
Revises: m8n9o0p1q2r3
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "n9o0p1q2r3s4"
down_revision: Union[str, Sequence[str], None] = "m8n9o0p1q2r3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("book_copies", sa.Column("rack_location", sa.String(100), nullable=True))
    op.add_column("book_copies", sa.Column("acquired_at", sa.Date(), nullable=True))


def downgrade() -> None:
    op.drop_column("book_copies", "acquired_at")
    op.drop_column("book_copies", "rack_location")
