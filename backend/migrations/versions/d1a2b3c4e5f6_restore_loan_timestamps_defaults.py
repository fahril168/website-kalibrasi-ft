"""restore loan timestamp defaults

Revision ID: d1a2b3c4e5f6
Revises: c8f2a1d4e6b9
Create Date: 2026-12-26
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d1a2b3c4e5f6"
down_revision: Union[str, Sequence[str], None] = "c8f2a1d4e6b9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column("loans", "requested_at", existing_type=sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP"))
    op.alter_column("loans", "created_at", existing_type=sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP"))
    op.alter_column("loans", "updated_at", existing_type=sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP"))
    op.alter_column("returns", "created_at", existing_type=sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP"))


def downgrade() -> None:
    op.alter_column("returns", "created_at", existing_type=sa.DateTime(), nullable=False, server_default=None)
    op.alter_column("loans", "updated_at", existing_type=sa.DateTime(), nullable=False, server_default=None)
    op.alter_column("loans", "created_at", existing_type=sa.DateTime(), nullable=False, server_default=None)
    op.alter_column("loans", "requested_at", existing_type=sa.DateTime(), nullable=False, server_default=None)
