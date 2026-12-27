"""add password reset requests

Revision ID: t4u5v6w7x8y9
Revises: s3t4u5v6w7x8
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "t4u5v6w7x8y9"
down_revision: Union[str, Sequence[str], None] = "s3t4u5v6w7x8"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "password_reset_requests",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column(
            "status",
            sa.String(length=20),
            nullable=False,
            server_default=sa.text("'pending'"),
        ),
        sa.Column(
            "requested_at",
            sa.DateTime(),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.Column("reviewed_by_user_id", sa.Integer(), nullable=True),
        sa.Column("reviewed_at", sa.DateTime(), nullable=True),
        sa.CheckConstraint(
            "status IN ('pending', 'approved', 'rejected')",
            name="ck_password_reset_requests_status",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["reviewed_by_user_id"], ["users.id"]),
    )
    op.create_index(
        "ix_password_reset_requests_status_requested",
        "password_reset_requests",
        ["status", "requested_at"],
    )
    op.create_index(
        "ix_password_reset_requests_user_status",
        "password_reset_requests",
        ["user_id", "status"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_password_reset_requests_user_status",
        table_name="password_reset_requests",
    )
    op.drop_index(
        "ix_password_reset_requests_status_requested",
        table_name="password_reset_requests",
    )
    op.drop_table("password_reset_requests")
