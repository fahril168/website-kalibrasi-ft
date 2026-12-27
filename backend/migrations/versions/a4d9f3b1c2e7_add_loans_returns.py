"""add loans and returns

Revision ID: a4d9f3b1c2e7
Revises: 79b35d22c410
Create Date: 2026-12-26
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a4d9f3b1c2e7"
down_revision: Union[str, Sequence[str], None] = "79b35d22c410"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "loans",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("status", sa.String(30), nullable=False, server_default="Pending"),
        sa.Column("requested_at", sa.DateTime(), server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.Column("approved_at", sa.DateTime()),
        sa.Column("borrowed_at", sa.DateTime()),
        sa.Column("due_date", sa.DateTime()),
        sa.Column("returned_at", sa.DateTime()),
        sa.Column("cancelled_at", sa.DateTime()),
        sa.Column("renewal_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("fine_amount", sa.Numeric(12, 2)),
        sa.Column("fine_paid", sa.Boolean(), nullable=False, server_default=sa.text("0")),
        sa.Column("note", sa.Text()),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.Column("updated_at", sa.DateTime(), server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.CheckConstraint(
            "status IN ('Pending', 'Approved', 'Rejected', 'Ready for Pickup', 'Borrowed', 'Returned', 'Overdue', 'Cancelled')",
            name="ck_loans_status",
        ),
    )
    op.create_index("ix_loans_user_id", "loans", ["user_id"])
    op.create_index("ix_loans_status", "loans", ["status"])

    op.create_table(
        "loan_items",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("loan_id", sa.Integer(), sa.ForeignKey("loans.id", ondelete="CASCADE"), nullable=False),
        sa.Column("book_id", sa.Integer(), sa.ForeignKey("books.id"), nullable=False),
        sa.Column("copy_id", sa.Integer(), sa.ForeignKey("book_copies.id"), nullable=False),
    )
    op.create_index("ix_loan_items_loan_id", "loan_items", ["loan_id"])
    op.create_index("ix_loan_items_copy_id", "loan_items", ["copy_id"])

    op.create_table(
        "returns",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("loan_id", sa.Integer(), sa.ForeignKey("loans.id"), nullable=False),
        sa.Column("processed_by", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("returned_at", sa.DateTime(), nullable=False),
        sa.Column("condition", sa.String(30)),
        sa.Column("fine_amount", sa.Numeric(12, 2), nullable=False, server_default="0"),
        sa.Column("note", sa.Text()),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("CURRENT_TIMESTAMP")),
    )
    op.create_index("ix_returns_loan_id", "returns", ["loan_id"])

    op.execute(sa.text(
        "INSERT INTO settings (`key`, `value`, `description`) VALUES "
        "('loan_limit_days','14','Durasi pinjam (hari)'),"
        "('renewal_extension_days','7','Perpanjangan peminjaman (hari)'),"
        "('renewal_limit','1','Maksimal perpanjangan'),"
        "('fine_per_day','0','Denda per hari (0 = nonaktif)') "
        "ON DUPLICATE KEY UPDATE `value`=VALUES(`value`)"
    ))
    op.execute(sa.text("UPDATE settings SET `value`='14' WHERE `key`='loan_limit_days'"))


def downgrade() -> None:
    op.drop_table("returns")
    op.drop_table("loan_items")
    op.drop_table("loans")
