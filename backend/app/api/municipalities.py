from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_superuser
from app.models.organization import Municipality
from app.models.user import User
from app.schemas.municipality import (
    MunicipalityCreate,
    MunicipalityUpdate,
    MunicipalityOut,
)

router = APIRouter()


@router.post(
    "/",
    response_model=MunicipalityOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Municipalities"],
)
def create_municipality(
    m_in: MunicipalityCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    if db.query(Municipality).filter(Municipality.code == m_in.code).first():
        raise HTTPException(status_code=400, detail="Municipality code already exists")
    m = Municipality(**m_in.model_dump())
    db.add(m)
    db.commit()
    db.refresh(m)
    return m


@router.get("/", response_model=List[MunicipalityOut], tags=["Municipalities"])
def list_municipalities(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    active_only: bool = Query(True),
):
    query = db.query(Municipality)
    if active_only:
        query = query.filter(Municipality.is_active == True)  # noqa: E712
    return query.offset(skip).limit(limit).all()


@router.get("/{municipality_id}", response_model=MunicipalityOut, tags=["Municipalities"])
def get_municipality(
    municipality_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    m = db.query(Municipality).filter(Municipality.id == municipality_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Municipality not found")
    return m


@router.put("/{municipality_id}", response_model=MunicipalityOut, tags=["Municipalities"])
def update_municipality(
    municipality_id: str,
    m_in: MunicipalityUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    m = db.query(Municipality).filter(Municipality.id == municipality_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Municipality not found")
    for field, value in m_in.model_dump(exclude_unset=True).items():
        setattr(m, field, value)
    db.add(m)
    db.commit()
    db.refresh(m)
    return m


@router.delete("/{municipality_id}", response_model=dict, tags=["Municipalities"])
def delete_municipality(
    municipality_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    m = db.query(Municipality).filter(Municipality.id == municipality_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Municipality not found")
    db.delete(m)
    db.commit()
    return {"detail": "Municipality deleted"}
