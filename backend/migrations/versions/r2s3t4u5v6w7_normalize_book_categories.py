"""replace study-program book categories with collection types

Revision ID: r2s3t4u5v6w7
Revises: q1r2s3t4u5v6
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "r2s3t4u5v6w7"
down_revision: Union[str, Sequence[str], None] = "q1r2s3t4u5v6"
branch_labels = None
depends_on = None

CATEGORY_TYPES = [
    ("Buku Wajib Mata Kuliah", "Buku inti yang digunakan dalam kegiatan perkuliahan"),
    ("Buku Bacaan Umum", "Buku penunjang pengetahuan dan pembelajaran"),
    ("Buku Referensi", "Kamus, ensiklopedia, direktori, atlas, dan handbook"),
    ("Buku Muatan Lokal", "Buku yang berkaitan dengan karya atau kekhasan institusi"),
    ("Buku Fiksi", "Novel, cerpen, dan karya sastra"),
]

LEGACY_PROGRAM_CATEGORIES = [
    "Teknik Sipil",
    "Teknik Lingkungan dan Rekayasa Infrastruktur",
    "Teknik Arsitektur",
    "Teknik Elektro",
    "Teknik Mesin",
    "Teknik Kelautan",
    "Informatika",
]


def upgrade() -> None:
    bind = op.get_bind()
    categories = sa.table(
        "categories",
        sa.column("id", sa.Integer),
        sa.column("name", sa.String(100)),
        sa.column("description", sa.String(255)),
        sa.column("is_active", sa.Boolean),
    )
    books = sa.table(
        "books",
        sa.column("category_id", sa.Integer),
    )

    for name, description in CATEGORY_TYPES:
        category_id = bind.scalar(
            sa.select(categories.c.id).where(categories.c.name == name)
        )
        if category_id is None:
            bind.execute(
                categories.insert().values(
                    name=name, description=description, is_active=True
                )
            )
        else:
            bind.execute(
                categories.update()
                .where(categories.c.id == category_id)
                .values(description=description, is_active=True)
            )

    general_category_id = bind.scalar(
        sa.select(categories.c.id).where(categories.c.name == "Buku Bacaan Umum")
    )
    legacy_ids = bind.scalars(
        sa.select(categories.c.id).where(
            categories.c.name.in_(LEGACY_PROGRAM_CATEGORIES)
        )
    ).all()
    if legacy_ids:
        bind.execute(
            books.update()
            .where(books.c.category_id.in_(legacy_ids))
            .values(category_id=general_category_id)
        )
        bind.execute(
            categories.update()
            .where(categories.c.id.in_(legacy_ids))
            .values(is_active=False)
        )


def downgrade() -> None:
    # Keep category assignments and rows intact: their previous values cannot
    # be reconstructed after several legacy categories were merged.
    pass
