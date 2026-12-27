from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.audit import audit
from ..core.database import get_db
from ..core.security import require_role
from ..models import Category, User

router = APIRouter(prefix="/categories", tags=["categories"])

class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=255)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Nama kategori tidak boleh kosong")
        return value

class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=255)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Nama kategori tidak boleh kosong")
        return value

class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: Optional[str] = None

@router.get("", response_model=list[CategoryOut])
def get_categories(db: Session = Depends(get_db)):
    return db.scalars(
        select(Category).where(Category.is_active.is_(True)).order_by(Category.name.asc())
    ).all()

@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    body: CategoryCreate,
    request: Request,
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    category = Category(name=body.name, description=body.description)
    db.add(category)
    db.flush()
    audit(
        db, user, "CREATE_CATEGORY", "categories", category.id,
        body.model_dump(), request,
    )
    db.commit()
    db.refresh(category)
    return category

@router.put("/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    body: CategoryUpdate,
    request: Request,
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    category = db.get(Category, category_id)
    if not category or not category.is_active:
        raise HTTPException(404, "Kategori tidak ditemukan")

    data = body.model_dump(exclude_unset=True)
    if "name" in data and data["name"] is None:
        raise HTTPException(422, "Nama kategori tidak boleh kosong")
    for key, value in data.items():
        setattr(category, key, value)
    audit(db, user, "UPDATE_CATEGORY", "categories", category.id, data, request)
    db.commit()
    db.refresh(category)
    return category

@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_category(
    category_id: int,
    request: Request,
    user: User = Depends(require_role("admin", "pustakawan")),
    db: Session = Depends(get_db),
):
    category = db.get(Category, category_id)
    if not category or not category.is_active:
        raise HTTPException(404, "Kategori tidak ditemukan")

    category.is_active = False
    audit(
        db, user, "ARCHIVE_CATEGORY", "categories", category.id,
        {"name": category.name}, request,
    )
    db.commit()
