from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class LibraryBase(BaseModel):
    name_ar: str
    name_fr: str
    name_en: str
    code: str
    municipality_id: UUID
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    library_type: str = "participating"
    supervisor_id: Optional[UUID] = None
    is_active: bool = True


class LibraryCreate(LibraryBase):
    pass


class LibraryUpdate(BaseModel):
    name_ar: Optional[str] = None
    name_fr: Optional[str] = None
    name_en: Optional[str] = None
    code: Optional[str] = None
    municipality_id: Optional[UUID] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    library_type: Optional[str] = None
    supervisor_id: Optional[UUID] = None
    is_active: Optional[bool] = None


class LibraryOut(LibraryBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
