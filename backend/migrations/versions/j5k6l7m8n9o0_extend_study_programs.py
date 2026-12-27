"""extend study programs

Revision ID: j5k6l7m8n9o0
Revises: i4j5k6l7m8n9
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "j5k6l7m8n9o0"
down_revision: Union[str, Sequence[str], None] = "i4j5k6l7m8n9"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("study_programs", sa.Column("code", sa.String(30), nullable=True))
    op.add_column("study_programs", sa.Column("degree", sa.String(30), nullable=True))
    op.add_column("study_programs", sa.Column("faculty", sa.String(150), nullable=True))
    op.add_column("study_programs", sa.Column("head_name", sa.String(150), nullable=True))
    op.add_column("study_programs", sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("1")))
    op.create_unique_constraint("uq_study_programs_code", "study_programs", ["code"])
    op.execute("UPDATE study_programs SET faculty='Fakultas Teknik', degree='S1' WHERE faculty IS NULL OR degree IS NULL")


def downgrade() -> None:
    op.drop_constraint("uq_study_programs_code", "study_programs", type_="unique")
    op.drop_column("study_programs", "is_active")
    op.drop_column("study_programs", "head_name")
    op.drop_column("study_programs", "faculty")
    op.drop_column("study_programs", "degree")
    op.drop_column("study_programs", "code")
