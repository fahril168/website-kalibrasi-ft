"""align visitor index

Revision ID: h3i4j5k6l7m8
Revises: g2h3i4j5k6l7
"""
from typing import Sequence, Union
from alembic import op
from sqlalchemy import inspect

revision: str = "h3i4j5k6l7m8"
down_revision: Union[str, Sequence[str], None] = "g2h3i4j5k6l7"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    existing_indexes = {idx["name"] for idx in inspect(bind).get_indexes("visitor_counts")}
    if "visit_date" in existing_indexes:
        op.drop_index("visit_date", table_name="visitor_counts")
    if "ix_visitor_counts_visit_date" in existing_indexes:
        op.drop_index("ix_visitor_counts_visit_date", table_name="visitor_counts")
    op.create_index("ix_visitor_counts_visit_date", "visitor_counts", ["visit_date"], unique=True)


def downgrade() -> None:
    bind = op.get_bind()
    existing_indexes = {idx["name"] for idx in inspect(bind).get_indexes("visitor_counts")}
    if "ix_visitor_counts_visit_date" in existing_indexes:
        op.drop_index("ix_visitor_counts_visit_date", table_name="visitor_counts")
    if "visit_date" not in existing_indexes:
        op.create_index("visit_date", "visitor_counts", ["visit_date"], unique=True)
