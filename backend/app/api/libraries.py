from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_superuser
from app.models.organization import Library
from app.models.user import User
from app.schemas.library import LibraryCreate, LibraryUpdate, LibraryOut

router = APIRouter()


@router.post(
    "/",
    response_model=LibraryOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Libraries"],
)
def create_library(
    lib_in: LibraryCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    if db.query(Library).filter(Library.code == lib_in.code).first():
        raise HTTPException(status_code=400, detail="Library code already exists")
    lib = Library(**lib_in.model_dump())
    db.add(lib)
    db.commit()
    db.refresh(lib)
    return lib


@router.get("/", response_model=List[LibraryOut], tags=["Libraries"])
def list_libraries(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    municipality_id: str | None = Query(None),
    active_only: bool = Query(True),
):
    query = db.query(Library)
    if municipality_id:
        query = query.filter(Library.municipality_id == municipality_id)
    if active_only:
        query = query.filter(Library.is_active == True)  # noqa: E712
    return query.offset(skip).limit(limit).all()


@router.get("/{library_id}", response_model=LibraryOut, tags=["Libraries"])
def get_library(
    library_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    lib = db.query(Library).filter(Library.id == library_id).first()
    if not lib:
        raise HTTPException(status_code=404, detail="Library not found")
    return lib


@router.put("/{library_id}", response_model=LibraryOut, tags=["Libraries"])
def update_library(
    library_id: str,
    lib_in: LibraryUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    lib = db.query(Library).filter(Library.id == library_id).first()
    if not lib:
        raise HTTPException(status_code=404, detail="Library not found")
    for field, value in lib_in.model_dump(exclude_unset=True).items():
        setattr(lib, field, value)
    db.add(lib)
    db.commit()
    db.refresh(lib)
    return lib


@router.delete("/{library_id}", response_model=dict, tags=["Libraries"])
def delete_library(
    library_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    lib = db.query(Library).filter(Library.id == library_id).first()
    if not lib:
        raise HTTPException(status_code=404, detail="Library not found")
    db.delete(lib)
    db.commit()
    return {"detail": "Library deleted"}
