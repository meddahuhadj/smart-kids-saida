from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class DeviceBase(BaseModel):
    uuid: str
    device_code: str
    municipality_id: UUID
    library_id: UUID
    android_version: Optional[str] = None
    app_version: Optional[str] = None
    connection_status: str = "offline"
    activation_status: str = "inactive"


class DeviceCreate(DeviceBase):
    pass


class DeviceUpdate(BaseModel):
    android_version: Optional[str] = None
    app_version: Optional[str] = None
    connection_status: Optional[str] = None
    activation_status: Optional[str] = None
    last_heartbeat: Optional[datetime] = None
    is_active: Optional[bool] = None


class DeviceOut(DeviceBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    last_sync_at: Optional[datetime] = None
    registered_at: Optional[datetime] = None
    last_heartbeat: Optional[datetime] = None
