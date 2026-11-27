"""SMART KIDS CHAMPIONS — Team API routes (integrated module)."""

from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_superuser
from app.models.champions import Team, TeamMember, AgeCategory
from app.models.organization import Child, Library, Municipality
from app.models.user import User
from app.schemas.champions import (
    TeamCreate,
    TeamOut,
    TeamUpdate,
    TeamMemberCreate,
    TeamMemberOut,
)

router = APIRouter()


# ---------------------------------------------------------------- teams
@router.post(
    "/",
    response_model=TeamOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Champions - Teams"],
)
def create_team(
    t_in: TeamCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    if db.query(Team).filter(Team.team_code == t_in.team_code).first():
        raise HTTPException(status_code=400, detail="Team code already exists")
    # Validate one eligible team per age category per municipality
    existing = (
        db.query(Team)
        .filter(
            Team.municipality_id == t_in.municipality_id,
            Team.age_category_id == t_in.age_category_id,
            Team.is_eligible == True,  # noqa: E712
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=400,
            detail="An eligible team already exists for this municipality and age category",
        )
    t = Team(**t_in.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    return t


@router.get("/", response_model=List[TeamOut], tags=["Champions - Teams"])
def list_teams(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    municipality_id: str | None = Query(None),
    age_category_id: str | None = Query(None),
    active_only: bool = Query(True),
):
    query = db.query(Team)
    if municipality_id:
        query = query.filter(Team.municipality_id == municipality_id)
    if age_category_id:
        query = query.filter(Team.age_category_id == age_category_id)
    if active_only:
        query = query.filter(Team.is_active == True)  # noqa: E712
    return query.offset(skip).limit(limit).all()


@router.get("/{team_id}", response_model=TeamOut, tags=["Champions - Teams"])
def get_team(
    team_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    t = db.query(Team).filter(Team.id == team_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Team not found")
    return t


@router.put("/{team_id}", response_model=TeamOut, tags=["Champions - Teams"])
def update_team(
    team_id: str,
    t_in: TeamUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    t = db.query(Team).filter(Team.id == team_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Team not found")
    for field, value in t_in.model_dump(exclude_unset=True).items():
        setattr(t, field, value)
    db.add(t)
    db.commit()
    db.refresh(t)
    return t


# -------------------------------------------------------------- team members
@router.post(
    "/{team_id}/members",
    response_model=TeamMemberOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Champions - Teams"],
)
def add_team_member(
    team_id: str,
    m_in: TeamMemberCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    child = db.query(Child).filter(Child.id == m_in.child_id).first()
    if not child:
        raise HTTPException(status_code=404, detail="Child not found")
    # Age eligibility check against team's age category
    age_cat = db.query(AgeCategory).filter(AgeCategory.id == team.age_category_id).first()
    if age_cat:
        from datetime import datetime, timezone
        age = (datetime.now(timezone.utc) - child.birth_date).days // 365
        if not (age_cat.min_age <= age <= age_cat.max_age):
            raise HTTPException(
                status_code=400,
                detail=f"Child age {age} is outside category range {age_cat.min_age}-{age_cat.max_age}",
            )
    member = TeamMember(**m_in.model_dump())
    db.add(member)
    db.commit()
    db.refresh(member)
    return member


@router.get(
    "/{team_id}/members", response_model=List[TeamMemberOut], tags=["Champions - Teams"]
)
def list_team_members(
    team_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    return db.query(TeamMember).filter(TeamMember.team_id == team_id).all()
