"""allow same study program name different degree

Revision ID: o0p1q2r3s4t5
Revises: n9o0p1q2r3s4
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "o0p1q2r3s4t5"
down_revision: Union[str, Sequence[str], None] = "n9o0p1q2r3s4"
branch_labels = None
depends_on = None


def _name_unique(inspector):
    for constraint in inspector.get_unique_constraints("study_programs"):
        if constraint.get("column_names") == ["name"]:
            return constraint.get("name")
    return None


def _name_degree_unique(inspector):
    for constraint in inspector.get_unique_constraints("study_programs"):
        if constraint.get("column_names") == ["name", "degree"]:
            return constraint.get("name")
    return None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    name_unique = _name_unique(inspector)
    if name_unique:
        op.drop_constraint(name_unique, "study_programs", type_="unique")
    inspector = sa.inspect(bind)
    if not _name_degree_unique(inspector):
        op.create_unique_constraint("uq_study_programs_name_degree", "study_programs", ["name", "degree"])


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    nd_unique = _name_degree_unique(inspector)
    if nd_unique:
        op.drop_constraint(nd_unique, "study_programs", type_="unique")
    inspector = sa.inspect(bind)
    if not _name_unique(inspector):
        op.create_unique_constraint("uq_study_programs_name", "study_programs", ["name"])
