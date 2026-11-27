"""SMART KIDS CHAMPIONS — Competition session API routes (integrated module)."""

from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_superuser
from app.models.champions import CompetitionSession
from app.models.organization import Device
from app.models.user import User
from app.schemas.champions import (
    CompetitionSessionCreate,
    CompetitionSessionOut,
    CompetitionSessionUpdate,
)

router = APIRouter()


# ---------------------------------------------------------------- sessions
@router.post(
    "/",
    response_model=CompetitionSessionOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Champions - Sessions"],
)
def create_session(
    s_in: CompetitionSessionCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    device = db.query(Device).filter(Device.id == s_in.device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    s = CompetitionSession(**s_in.model_dump())
    db.add(s)
    db.commit()
    db.refresh(s)
    return s


@router.get("/", response_model=List[CompetitionSessionOut], tags=["Champions - Sessions"])
def list_sessions(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    competition_id: str | None = Query(None),
    team_id: str | None = Query(None),
    device_id: str | None = Query(None),
    sync_status: str | None = Query(None),
    active_only: bool = Query(True),
):
    query = db.query(CompetitionSession)
    if competition_id:
        query = query.filter(CompetitionSession.competition_id == competition_id)
    if team_id:
        query = query.filter(CompetitionSession.team_id == team_id)
    if device_id:
        query = query.filter(CompetitionSession.device_id == device_id)
    if sync_status:
        query = query.filter(CompetitionSession.sync_status == sync_status)
    if active_only:
        # sessions don't have is_active; filter by not null started_at
        query = query.filter(CompetitionSession.started_at.is_not(None))
    return query.offset(skip).limit(limit).all()


@router.get("/{session_id}", response_model=CompetitionSessionOut, tags=["Champions - Sessions"])
def get_session(
    session_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    s = db.query(CompetitionSession).filter(CompetitionSession.id == session_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Session not found")
    return s


@router.put("/{session_id}", response_model=CompetitionSessionOut, tags=["Champions - Sessions"])
def update_session(
    session_id: str,
    s_in: CompetitionSessionUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    s = db.query(CompetitionSession).filter(CompetitionSession.id == session_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Session not found")
    for field, value in s_in.model_dump(exclude_unset=True).items():
        setattr(s, field, value)
    db.add(s)
    db.commit()
    db.refresh(s)
    return s
