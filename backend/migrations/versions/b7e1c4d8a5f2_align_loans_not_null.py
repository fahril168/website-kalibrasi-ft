"""align loans timestamp not null

Revision ID: b7e1c4d8a5f2
Revises: a4d9f3b1c2e7
Create Date: 2026-12-26
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b7e1c4d8a5f2"
down_revision: Union[str, Sequence[str], None] = "a4d9f3b1c2e7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column("loans", "requested_at", existing_type=sa.DateTime(), nullable=False)
    op.alter_column("loans", "created_at", existing_type=sa.DateTime(), nullable=False)
    op.alter_column("loans", "updated_at", existing_type=sa.DateTime(), nullable=False)
    op.alter_column("returns", "created_at", existing_type=sa.DateTime(), nullable=False)


def downgrade() -> None:
    op.alter_column("returns", "created_at", existing_type=sa.DateTime(), nullable=True)
    op.alter_column("loans", "updated_at", existing_type=sa.DateTime(), nullable=True)
    op.alter_column("loans", "created_at", existing_type=sa.DateTime(), nullable=True)
    op.alter_column("loans", "requested_at", existing_type=sa.DateTime(), nullable=True)
