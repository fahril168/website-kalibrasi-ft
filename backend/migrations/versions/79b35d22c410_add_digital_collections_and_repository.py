"""add digital collections and repository

Revision ID: 79b35d22c410
Revises: ee2fb3c61505
Create Date: 2026-12-26 06:10:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "79b35d22c410"
down_revision: Union[str, Sequence[str], None] = "ee2fb3c61505"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "digital_collections",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("authors", sa.String(length=255), nullable=True),
        sa.Column("publication_year", sa.Integer(), nullable=True),
        sa.Column("document_type", sa.String(length=60), nullable=False),
        sa.Column("abstract", sa.Text(), nullable=True),
        sa.Column("study_program_id", sa.Integer(), nullable=True),
        sa.Column("keywords", sa.String(length=500), nullable=True),
        sa.Column(
            "access_level",
            sa.String(length=20),
            server_default="public",
            nullable=False,
        ),
        sa.Column("external_url", sa.String(length=2048), nullable=True),
        sa.Column("file_key", sa.String(length=32), nullable=True),
        sa.Column("original_filename", sa.String(length=255), nullable=True),
        sa.Column("file_size", sa.Integer(), nullable=True),
        sa.Column(
            "is_archived",
            sa.Boolean(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column("created_by", sa.Integer(), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.CheckConstraint(
            "access_level IN ('public', 'restricted', 'external', 'metadata_only')",
            name="ck_digital_collections_access_level",
        ),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"]),
        sa.ForeignKeyConstraint(["study_program_id"], ["study_programs.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("file_key"),
    )
    op.create_index(
        "ix_digital_collections_archive_type",
        "digital_collections",
        ["is_archived", "document_type"],
    )
    op.create_index(
        op.f("ix_digital_collections_is_archived"),
        "digital_collections",
        ["is_archived"],
        unique=False,
    )

    op.create_table(
        "repositories",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("author_name", sa.String(length=150), nullable=False),
        sa.Column("student_number", sa.String(length=30), nullable=True),
        sa.Column("supervisor_name", sa.String(length=150), nullable=True),
        sa.Column("study_program_id", sa.Integer(), nullable=True),
        sa.Column("publication_year", sa.Integer(), nullable=True),
        sa.Column("document_type", sa.String(length=60), nullable=False),
        sa.Column("abstract", sa.Text(), nullable=True),
        sa.Column("keywords", sa.String(length=500), nullable=True),
        sa.Column(
            "access_level",
            sa.String(length=20),
            server_default="full_access",
            nullable=False,
        ),
        sa.Column("file_key", sa.String(length=32), nullable=True),
        sa.Column("original_filename", sa.String(length=255), nullable=True),
        sa.Column("file_size", sa.Integer(), nullable=True),
        sa.Column(
            "is_archived",
            sa.Boolean(),
            server_default=sa.text("0"),
            nullable=False,
        ),
        sa.Column("created_by", sa.Integer(), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.CheckConstraint(
            "access_level IN ('full_access', 'restricted', 'metadata_only', 'abstract_only')",
            name="ck_repositories_access_level",
        ),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"]),
        sa.ForeignKeyConstraint(["study_program_id"], ["study_programs.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("file_key"),
    )
    op.create_index(
        "ix_repositories_archive_type",
        "repositories",
        ["is_archived", "document_type"],
    )
    op.create_index(
        op.f("ix_repositories_is_archived"),
        "repositories",
        ["is_archived"],
        unique=False,
    )

    op.create_table(
        "access_logs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("resource_type", sa.String(length=40), nullable=False),
        sa.Column("resource_id", sa.Integer(), nullable=False),
        sa.Column("action", sa.String(length=40), nullable=False),
        sa.Column("outcome", sa.String(length=20), nullable=False),
        sa.Column("ip_address", sa.String(length=45), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_access_logs_resource",
        "access_logs",
        ["resource_type", "resource_id", "created_at"],
    )
    op.create_index(
        op.f("ix_access_logs_created_at"),
        "access_logs",
        ["created_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_access_logs_created_at"), table_name="access_logs")
    op.drop_index("ix_access_logs_resource", table_name="access_logs")
    op.drop_table("access_logs")
    op.drop_index(op.f("ix_repositories_is_archived"), table_name="repositories")
    op.drop_index("ix_repositories_archive_type", table_name="repositories")
    op.drop_table("repositories")
    op.drop_index(
        op.f("ix_digital_collections_is_archived"),
        table_name="digital_collections",
    )
    op.drop_index(
        "ix_digital_collections_archive_type",
        table_name="digital_collections",
    )
    op.drop_table("digital_collections")
