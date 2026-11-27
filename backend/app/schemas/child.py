from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ChildBase(BaseModel):
    child_code: str
    first_name: str
    last_name: str
    birth_date: datetime
    municipality_id: UUID
    library_id: UUID
    guardian_name: Optional[str] = None
    guardian_phone: Optional[str] = None
    consent_given: bool = False
    consent_date: Optional[datetime] = None
    is_active: bool = True


class ChildCreate(ChildBase):
    pass


class ChildUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    birth_date: Optional[datetime] = None
    municipality_id: Optional[UUID] = None
    library_id: Optional[UUID] = None
    guardian_name: Optional[str] = None
    guardian_phone: Optional[str] = None
    consent_given: Optional[bool] = None
    consent_date: Optional[datetime] = None
    is_active: Optional[bool] = None


class ChildOut(ChildBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
