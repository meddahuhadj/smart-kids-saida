"""SMART KIDS CHAMPIONS — Rewards & certificates API routes (integrated module)."""

from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_superuser
from app.models.champions import Reward, Certificate
from app.schemas.champions import RewardCreate, RewardOut, CertificateCreate, CertificateOut

router = APIRouter()


# ------------------------------------------------------------------ rewards
@router.post(
    "/rewards",
    response_model=RewardOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Champions - Rewards"],
)
def create_reward(
    r_in: RewardCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    if db.query(Reward).filter(Reward.code == r_in.code).first():
        raise HTTPException(status_code=400, detail="Reward code already exists")
    r = Reward(**r_in.model_dump())
    db.add(r)
    db.commit()
    db.refresh(r)
    return r


@router.get("/rewards", response_model=List[RewardOut], tags=["Champions - Rewards"])
def list_rewards(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    active_only: bool = Query(True),
):
    query = db.query(Reward)
    if active_only:
        query = query.filter(Reward.is_active == True)  # noqa: E712
    return query.offset(skip).limit(limit).all()


# -------------------------------------------------------------- certificates
@router.post(
    "/certificates",
    response_model=CertificateOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Champions - Rewards"],
)
def create_certificate(
    c_in: CertificateCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    if db.query(Certificate).filter(Certificate.certificate_code == c_in.certificate_code).first():
        raise HTTPException(status_code=400, detail="Certificate code already exists")
    c = Certificate(**c_in.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.get(
    "/certificates", response_model=List[CertificateOut], tags=["Champions - Rewards"]
)
def list_certificates(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    competition_id: str | None = Query(None),
    recipient_type: str | None = Query(None),
):
    query = db.query(Certificate)
    if competition_id:
        query = query.filter(Certificate.competition_id == competition_id)
    if recipient_type:
        query = query.filter(Certificate.recipient_type == recipient_type)
    return query.offset(skip).limit(limit).all()
