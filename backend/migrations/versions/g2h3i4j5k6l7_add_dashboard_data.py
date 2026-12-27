"""add dashboard data

Revision ID: g2h3i4j5k6l7
Revises: f1e2d3c4b5a6
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "g2h3i4j5k6l7"
down_revision: Union[str, Sequence[str], None] = "f1e2d3c4b5a6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "visitor_counts",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("visit_date", sa.DateTime(), nullable=False),
        sa.Column("count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("recorded_by", sa.Integer(), sa.ForeignKey("users.id")),
    )
    op.create_index("ix_visitor_counts_visit_date", "visitor_counts", ["visit_date"], unique=True)
    op.create_table(
        "satisfaction_ratings",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("rating", sa.Integer(), nullable=False),
        sa.Column("comment", sa.Text()),
        sa.Column("source_type", sa.String(30), nullable=False),
        sa.Column("source_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint("rating BETWEEN 1 AND 5", name="ck_satisfaction_rating"),
    )
    op.create_index("ix_satisfaction_ratings_user_id", "satisfaction_ratings", ["user_id"])


def downgrade() -> None:
    op.drop_table("satisfaction_ratings")
    op.drop_table("visitor_counts")
