"""add clearances

Revision ID: c8f2a1d4e6b9
Revises: b7e1c4d8a5f2
Create Date: 2026-12-26
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c8f2a1d4e6b9"
down_revision: Union[str, Sequence[str], None] = "b7e1c4d8a5f2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "clearances",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("reference_number", sa.String(40), nullable=False, unique=True),
        sa.Column("status", sa.String(30), nullable=False, server_default="Draft"),
        sa.Column("purpose", sa.String(255)),
        sa.Column("notes", sa.Text()),
        sa.Column("letter_number", sa.String(100), unique=True),
        sa.Column("verification_code", sa.String(64), unique=True),
        sa.Column("letter_file_key", sa.String(64)),
        sa.Column("issued_at", sa.DateTime()),
        sa.Column("submitted_at", sa.DateTime()),
        sa.Column("verified_at", sa.DateTime()),
        sa.Column("archived_at", sa.DateTime()),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("updated_at", sa.DateTime(), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint(
            "status IN ('Draft', 'Submitted', 'Under Verification', 'Revision Required', 'Approved', 'Rejected', 'Issued')",
            name="ck_clearances_status",
        ),
    )
    op.create_index("ix_clearances_user_id", "clearances", ["user_id"])
    op.create_index("ix_clearances_status", "clearances", ["status"])

    op.create_table(
        "clearance_documents",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("clearance_id", sa.Integer(), sa.ForeignKey("clearances.id", ondelete="CASCADE"), nullable=False),
        sa.Column("original_filename", sa.String(255), nullable=False),
        sa.Column("file_key", sa.String(64), nullable=False),
        sa.Column("mime_type", sa.String(100), nullable=False),
        sa.Column("file_size", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
    )
    op.create_index("ix_clearance_documents_clearance_id", "clearance_documents", ["clearance_id"])

    op.execute(sa.text(
        "INSERT INTO settings (`key`, `value`, `description`) VALUES "
        "('clearance_letter_header','FAKULTAS TEKNIK UNIVERSITAS HALU OLEO','Kop surat bebas pustaka'),"
        "('clearance_official_name','Kepala Perpustakaan','Nama pejabat surat bebas pustaka'),"
        "('clearance_letter_number_format','{year}/{sequence}/BPFT','Format nomor surat bebas pustaka'),"
        "('clearance_public_base_url','http://localhost:5173','URL frontend untuk QR surat') "
        "ON DUPLICATE KEY UPDATE `value`=VALUES(`value`)"
    ))


def downgrade() -> None:
    op.drop_table("clearance_documents")
    op.drop_table("clearances")
