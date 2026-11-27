from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class MunicipalityBase(BaseModel):
    name_ar: str
    name_fr: str
    name_en: str
    code: str
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    governorate: str = "Saïda"
    is_active: bool = True


class MunicipalityCreate(MunicipalityBase):
    pass


class MunicipalityUpdate(BaseModel):
    name_ar: Optional[str] = None
    name_fr: Optional[str] = None
    name_en: Optional[str] = None
    code: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    governorate: Optional[str] = None
    is_active: Optional[bool] = None


class MunicipalityOut(MunicipalityBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
