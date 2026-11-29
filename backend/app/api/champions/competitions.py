"""SMART KIDS CHAMPIONS — Competition API routes (integrated module)."""

from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_superuser
from app.models.champions import AgeCategory, Competition, CompetitionCategory, Subject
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


COMPETITION_FORMATS = [
    {"code": "quiz", "name_ar": "مسابقة معرفية", "name_fr": "Quiz classique", "name_en": "Classic quiz", "description_fr": "Questions à choix multiples, vrai/faux ou réponses numériques.", "config": {"question_count": 20, "supports_answers": True}},
    {"code": "duel", "name_ar": "المواجهة بين البلديات", "name_fr": "Duel intercommunal", "name_en": "Inter-municipal duel", "description_fr": "10 questions, 30 secondes par question et bonus de rapidité.", "config": {"question_count": 10, "time_limit_seconds": 30, "speed_bonus": True}},
    {"code": "treasure_hunt", "name_ar": "مطاردة الكنوز الرقمية", "name_fr": "Chasse au trésor numérique", "name_en": "Digital treasure hunt", "description_fr": "Énigmes, indices culturels et codes secrets à découvrir.", "config": {"requires_secret_code": True, "supports_media": True}},
    {"code": "reading_marathon", "name_ar": "ماراثون القراءة", "name_fr": "Marathon de lecture", "name_en": "Reading marathon", "description_fr": "Lecture, compréhension, résumé, vocabulaire et présentation orale.", "config": {"required_skills": ["reading", "comprehension", "summary", "vocabulary", "oral"]}},
    {"code": "mystery_test", "name_ar": "التحدي السري", "name_fr": "Épreuve mystère", "name_en": "Mystery challenge", "description_fr": "Une épreuve surprise révélée à une heure déterminée.", "config": {"scheduled_reveal": True, "subject_hidden_until_start": True}},
    {"code": "citizen_ecological", "name_ar": "التحدي المواطني والبيئي", "name_fr": "Défi citoyen et écologique", "name_en": "Citizen and ecological challenge", "description_fr": "Mission locale sur l'environnement, l'eau, la propreté, le patrimoine ou la sensibilisation.", "config": {"mission_types": ["environment", "water", "cleanliness", "heritage", "awareness"]}},
    {"code": "project_month", "name_ar": "مشروع الشهر", "name_fr": "Projet du mois", "name_en": "Project of the month", "description_fr": "Exposé, vidéo, affiche, maquette ou présentation évaluée par un jury.", "config": {"submission_types": ["presentation", "video", "poster", "model", "digital_project"]}},
]


@router.get("/subjects", tags=["Champions - Competitions"])
def list_subjects(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    return (
        db.query(Subject)
        .filter(Subject.is_active == True)  # noqa: E712
        .order_by(Subject.name_fr.asc())
        .all()
    )


@router.get("/age-categories", tags=["Champions - Competitions"])
def list_age_categories(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    return (
        db.query(AgeCategory)
        .filter(AgeCategory.is_active == True)  # noqa: E712
        .order_by(AgeCategory.min_age.asc())
        .all()
    )


@router.get("/formats", tags=["Champions - Competitions"])
def list_competition_formats(
    current_user: Annotated[User, Depends(get_current_user)],
):
    return COMPETITION_FORMATS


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
    payload = cat_in.model_dump()
    payload["competition_id"] = competition_id
    cat = CompetitionCategory(**payload)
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
