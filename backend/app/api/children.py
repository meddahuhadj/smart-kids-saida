from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_superuser
from app.models.organization import Child
from app.models.user import User
from app.schemas.child import ChildCreate, ChildUpdate, ChildOut

router = APIRouter()


@router.post(
    "/",
    response_model=ChildOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Children"],
)
def create_child(
    c_in: ChildCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    if db.query(Child).filter(Child.child_code == c_in.child_code).first():
        raise HTTPException(status_code=400, detail="Child code already exists")
    c = Child(**c_in.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.get("/", response_model=List[ChildOut], tags=["Children"])
def list_children(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    municipality_id: str | None = Query(None),
    library_id: str | None = Query(None),
    active_only: bool = Query(True),
):
    query = db.query(Child)
    if municipality_id:
        query = query.filter(Child.municipality_id == municipality_id)
    if library_id:
        query = query.filter(Child.library_id == library_id)
    if active_only:
        query = query.filter(Child.is_active == True)  # noqa: E712
    return query.offset(skip).limit(limit).all()


@router.get("/{child_id}", response_model=ChildOut, tags=["Children"])
def get_child(
    child_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    c = db.query(Child).filter(Child.id == child_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Child not found")
    return c


@router.put("/{child_id}", response_model=ChildOut, tags=["Children"])
def update_child(
    child_id: str,
    c_in: ChildUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    c = db.query(Child).filter(Child.id == child_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Child not found")
    for field, value in c_in.model_dump(exclude_unset=True).items():
        setattr(c, field, value)
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.delete("/{child_id}", response_model=dict, tags=["Children"])
def delete_child(
    child_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    c = db.query(Child).filter(Child.id == child_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Child not found")
    db.delete(c)
    db.commit()
    return {"detail": "Child deleted"}
