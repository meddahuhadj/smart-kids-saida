"""SMART KIDS CHAMPIONS — Ranking API routes (integrated module).

Municipal ranking formula (configurable default):
    Municipality score = Sum of eligible team scores / Number of eligible teams
Separate rankings are generated per age category.
"""

from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_superuser
from app.models.champions import TeamRanking, MunicipalRanking
from app.models.user import User
from app.schemas.champions import TeamRankingOut, MunicipalRankingOut

router = APIRouter()


# -------------------------------------------------------------- team rankings
@router.get("/teams", response_model=List[TeamRankingOut], tags=["Champions - Rankings"])
def list_team_rankings(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    competition_id: str | None = Query(None),
    age_category_id: str | None = Query(None),
):
    query = db.query(TeamRanking)
    if competition_id:
        query = query.filter(TeamRanking.competition_id == competition_id)
    if age_category_id:
        query = query.filter(TeamRanking.age_category_id == age_category_id)
    query = query.order_by(TeamRanking.rank_position.asc())
    return query.offset(skip).limit(limit).all()


# ------------------------------------------------------- municipal rankings
@router.get(
    "/municipalities", response_model=List[MunicipalRankingOut], tags=["Champions - Rankings"]
)
def list_municipal_rankings(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    competition_id: str | None = Query(None),
    age_category_id: str | None = Query(None),
):
    query = db.query(MunicipalRanking)
    if competition_id:
        query = query.filter(MunicipalRanking.competition_id == competition_id)
    if age_category_id:
        query = query.filter(MunicipalRanking.age_category_id == age_category_id)
    query = query.order_by(MunicipalRanking.rank_position.asc())
    return query.offset(skip).limit(limit).all()



@router.post(
    "/compute/{competition_id}",
    status_code=status.HTTP_202_ACCEPTED,
    tags=["Champions - Rankings"],
)
def compute_rankings(
    competition_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    """Recompute team and municipal rankings for a competition.

    Uses backend-validated score records only. Municipal score =
    sum(eligible team scores) / count(eligible teams).
    """
    from app.models.champions import ScoreRecord, Team, AgeCategory
    from sqlalchemy import func
    from datetime import datetime, timezone

    # Clear existing rankings for this competition
    db.query(TeamRanking).filter(TeamRanking.competition_id == competition_id).delete()
    db.query(MunicipalRanking).filter(MunicipalRanking.competition_id == competition_id).delete()
    db.commit()

    age_categories = (
        db.query(AgeCategory)
        .join(Team, Team.age_category_id == AgeCategory.id)
        .join(ScoreRecord, ScoreRecord.team_id == Team.id)
        .filter(ScoreRecord.competition_id == competition_id)
        .filter(ScoreRecord.is_validated == True)  # noqa: E712
        .filter(Team.is_eligible == True)  # noqa: E712
        .distinct()
        .all()
    )

    now = datetime.now(timezone.utc)

    for ac in age_categories:
        # Team rankings within this age category
        team_scores = (
            db.query(ScoreRecord.team_id, func.sum(ScoreRecord.final_score).label("total"))
            .filter(ScoreRecord.competition_id == competition_id)
            .filter(ScoreRecord.age_category_id == ac.id)
            .filter(ScoreRecord.is_validated == True)  # noqa: E712
            .group_by(ScoreRecord.team_id)
            .all()
        )
        team_scores_sorted = sorted(team_scores, key=lambda x: x.total, reverse=True)
        for pos, (tid, total) in enumerate(team_scores_sorted, start=1):
            db.add(
                TeamRanking(
                    competition_id=competition_id,
                    age_category_id=ac.id,
                    team_id=tid,
                    total_score=total or 0,
                    rank_position=pos,
                    is_eligible=True,
                    computed_at=now,
                )
            )

        # Municipal rankings within this age category
        # Municipality score = sum of eligible team scores / number of eligible teams
        municipal_scores = (
            db.query(
                Team.municipality_id,
                func.sum(ScoreRecord.final_score).label("total_score"),
                func.count(func.distinct(Team.id)).label("team_count"),
            )
            .join(ScoreRecord, ScoreRecord.team_id == Team.id)
            .filter(ScoreRecord.competition_id == competition_id)
            .filter(ScoreRecord.age_category_id == ac.id)
            .filter(ScoreRecord.is_validated == True)  # noqa: E712
            .filter(Team.is_eligible == True)  # noqa: E712
            .group_by(Team.municipality_id)
            .all()
        )
        municipal_rows = []
        for mid, total_score, team_count in municipal_scores:
            avg = (total_score or 0) / team_count if team_count else 0
            municipal_rows.append((mid, total_score or 0, team_count, avg))
        municipal_rows.sort(key=lambda x: x[3], reverse=True)
        for pos, (mid, total_score, team_count, avg) in enumerate(municipal_rows, start=1):
            db.add(
                MunicipalRanking(
                    competition_id=competition_id,
                    age_category_id=ac.id,
                    municipality_id=mid,
                    total_team_score=total_score,
                    eligible_team_count=team_count,
                    average_score=round(avg, 2),
                    rank_position=pos,
                    computed_at=now,
                )
            )

    db.commit()
    return {"detail": "Rankings computed", "competition_id": competition_id}
