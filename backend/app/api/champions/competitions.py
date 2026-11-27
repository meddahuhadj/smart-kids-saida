"""SMART KIDS CHAMPIONS — Competition API routes (integrated module)."""

from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_superuser
from app.models.champions import Competition, CompetitionCategory
from app.models.organization import Municipality
from app.models.user import User
from app.schemas.champions import (
    CompetitionCreate,
    CompetitionOut,
    CompetitionUpdate,
    CompetitionCategoryCreate,
    CompetitionCategoryOut,
)

router = APIRouter()


# ---------------------------------------------------------------- competitions
@router.post(
    "/",
    response_model=CompetitionOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Champions - Competitions"],
)
def create_competition(
    c_in: CompetitionCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    if db.query(Competition).filter(Competition.competition_code == c_in.competition_code).first():
        raise HTTPException(status_code=400, detail="Competition code already exists")
    c = Competition(**c_in.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.get("/", response_model=List[CompetitionOut], tags=["Champions - Competitions"])
def list_competitions(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    published_only: bool = Query(False),
    active_only: bool = Query(True),
):
    query = db.query(Competition)
    if published_only:
        query = query.filter(Competition.is_published == True)  # noqa: E712
    if active_only:
        query = query.filter(Competition.is_active == True)  # noqa: E712
    return query.offset(skip).limit(limit).all()


@router.get("/{competition_id}", response_model=CompetitionOut, tags=["Champions - Competitions"])
def get_competition(
    competition_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    c = db.query(Competition).filter(Competition.id == competition_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Competition not found")
    return c


@router.put("/{competition_id}", response_model=CompetitionOut, tags=["Champions - Competitions"])
def update_competition(
    competition_id: str,
    c_in: CompetitionUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    c = db.query(Competition).filter(Competition.id == competition_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Competition not found")
    for field, value in c_in.model_dump(exclude_unset=True).items():
        setattr(c, field, value)
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.post("/{competition_id}/publish", response_model=CompetitionOut, tags=["Champions - Competitions"])
def publish_competition(
    competition_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    c = db.query(Competition).filter(Competition.id == competition_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Competition not found")
    c.is_published = True
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


# ------------------------------------------------- competition categories
@router.post(
    "/{competition_id}/categories",
    response_model=CompetitionCategoryOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Champions - Competitions"],
)
def add_competition_category(
    competition_id: str,
    cat_in: CompetitionCategoryCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    comp = db.query(Competition).filter(Competition.id == competition_id).first()
    if not comp:
        raise HTTPException(status_code=404, detail="Competition not found")
    cat = CompetitionCategory(**cat_in.model_dump())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.get(
    "/{competition_id}/categories",
    response_model=List[CompetitionCategoryOut],
    tags=["Champions - Competitions"],
)
def list_competition_categories(
    competition_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    return (
        db.query(CompetitionCategory)
        .filter(CompetitionCategory.competition_id == competition_id)
        .all()
    )
