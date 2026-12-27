"""seed stage8 permissions

Revision ID: f1e2d3c4b5a6
Revises: e2f3a4b5c6d7
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "f1e2d3c4b5a6"
down_revision: Union[str, Sequence[str], None] = "e2f3a4b5c6d7"
branch_labels = None
depends_on = None

PERMISSIONS = [
    "users.manage", "roles.manage", "study_programs.manage", "master_data.manage",
    "audit.view", "settings.manage", "dashboard.view",
]


def upgrade() -> None:
    bind = op.get_bind()
    for code in PERMISSIONS:
        bind.execute(sa.text("INSERT IGNORE INTO permissions (code) VALUES (:code)"), {"code": code})
    bind.execute(sa.text(
        "INSERT IGNORE INTO role_permissions (role_id, permission_id) "
        "SELECT r.id, p.id FROM roles r JOIN permissions p "
        "WHERE r.name IN ('admin')"
    ))


def downgrade() -> None:
    bind = op.get_bind()
    bind.execute(sa.text(
        "DELETE rp FROM role_permissions rp JOIN roles r ON r.id=rp.role_id "
        "JOIN permissions p ON p.id=rp.permission_id WHERE r.name='admin'"
    ))
    bind.execute(sa.text("DELETE FROM permissions WHERE code IN ('users.manage','roles.manage','study_programs.manage','master_data.manage','audit.view','settings.manage','dashboard.view')"))
