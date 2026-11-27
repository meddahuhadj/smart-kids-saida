from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_superuser
from app.models.organization import Device
from app.models.user import User
from app.schemas.device import DeviceCreate, DeviceUpdate, DeviceOut

router = APIRouter()


@router.post(
    "/",
    response_model=DeviceOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Devices"],
)
def create_device(
    d_in: DeviceCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    if db.query(Device).filter(Device.uuid == d_in.uuid).first():
        raise HTTPException(status_code=400, detail="Device UUID already registered")
    if db.query(Device).filter(Device.device_code == d_in.device_code).first():
        raise HTTPException(status_code=400, detail="Device code already exists")
    d = Device(**d_in.model_dump())
    db.add(d)
    db.commit()
    db.refresh(d)
    return d


@router.get("/", response_model=List[DeviceOut], tags=["Devices"])
def list_devices(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    municipality_id: str | None = Query(None),
    library_id: str | None = Query(None),
    active_only: bool = Query(True),
):
    query = db.query(Device)
    if municipality_id:
        query = query.filter(Device.municipality_id == municipality_id)
    if library_id:
        query = query.filter(Device.library_id == library_id)
    if active_only:
        query = query.filter(Device.is_active == True)  # noqa: E712
    return query.offset(skip).limit(limit).all()


@router.get("/{device_id}", response_model=DeviceOut, tags=["Devices"])
def get_device(
    device_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    d = db.query(Device).filter(Device.id == device_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Device not found")
    return d


@router.put("/{device_id}", response_model=DeviceOut, tags=["Devices"])
def update_device(
    device_id: str,
    d_in: DeviceUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    d = db.query(Device).filter(Device.id == device_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Device not found")
    for field, value in d_in.model_dump(exclude_unset=True).items():
        setattr(d, field, value)
    db.add(d)
    db.commit()
    db.refresh(d)
    return d


@router.delete("/{device_id}", response_model=dict, tags=["Devices"])
def delete_device(
    device_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    d = db.query(Device).filter(Device.id == device_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Device not found")
    db.delete(d)
    db.commit()
    return {"detail": "Device deleted"}
