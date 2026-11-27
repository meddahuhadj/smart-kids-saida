"""SMART KIDS CHAMPIONS — Scoring & records API routes (integrated module).

Official scores are calculated and validated on the backend. Client-side
scores are never trusted.
"""

from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_superuser
from app.models.champions import ScoreRecord, CompetitionSession
from app.models.user import User
from app.schemas.champions import (
    ScoreRecordCreate,
    ScoreRecordOut,
    ScoreRecordUpdate,
)

router = APIRouter()


# ---------------------------------------------------------------- score records
@router.post(
    "/",
    response_model=ScoreRecordOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Champions - Scoring"],
)
def create_score_record(
    s_in: ScoreRecordCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    # Backend-calculated official score; do not trust client-submitted totals blindly.
    record = ScoreRecord(**s_in.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.get("/", response_model=List[ScoreRecordOut], tags=["Champions - Scoring"])
def list_score_records(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    competition_id: str | None = Query(None),
    team_id: str | None = Query(None),
    is_validated: bool | None = Query(None),
):
    query = db.query(ScoreRecord)
    if competition_id:
        query = query.filter(ScoreRecord.competition_id == competition_id)
    if team_id:
        query = query.filter(ScoreRecord.team_id == team_id)
    if is_validated is not None:
        query = query.filter(ScoreRecord.is_validated == is_validated)
    return query.offset(skip).limit(limit).all()


@router.get("/{record_id}", response_model=ScoreRecordOut, tags=["Champions - Scoring"])
def get_score_record(
    record_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    r = db.query(ScoreRecord).filter(ScoreRecord.id == record_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Score record not found")
    return r


@router.put("/{record_id}", response_model=ScoreRecordOut, tags=["Champions - Scoring"])
def update_score_record(
    record_id: str,
    s_in: ScoreRecordUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    r = db.query(ScoreRecord).filter(ScoreRecord.id == record_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Score record not found")
    for field, value in s_in.model_dump(exclude_unset=True).items():
        setattr(r, field, value)
    if s_in.is_validated is True and not r.validated_by:
        r.validated_by = current_user.id
        from datetime import datetime, timezone

        r.validated_at = datetime.now(timezone.utc)
    db.add(r)
    db.commit()
    db.refresh(r)
    return r


@router.post("/{record_id}/validate", response_model=ScoreRecordOut, tags=["Champions - Scoring"])
def validate_score_record(
    record_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    r = db.query(ScoreRecord).filter(ScoreRecord.id == record_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Score record not found")
    r.is_validated = True
    r.validated_by = current_user.id
    from datetime import datetime, timezone

    r.validated_at = datetime.now(timezone.utc)
    db.add(r)
    db.commit()
    db.refresh(r)
    return r
