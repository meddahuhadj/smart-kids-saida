"""SMART KIDS CHAMPIONS — Question API routes (integrated module)."""

from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_superuser
from app.models.champions import Question, QuestionTranslation, Answer, Quiz
from app.schemas.champions import (
    QuestionCreate,
    QuestionOut,
    QuestionUpdate,
    QuestionTranslationCreate,
    QuestionTranslationOut,
    AnswerCreate,
    AnswerOut,
)

router = APIRouter()


# ---------------------------------------------------------------- questions
@router.post(
    "/",
    response_model=QuestionOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Champions - Questions"],
)
def create_question(
    q_in: QuestionCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    quiz = db.query(Quiz).filter(Quiz.id == q_in.quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    q = Question(**q_in.model_dump())
    db.add(q)
    db.commit()
    db.refresh(q)
    return q


@router.get("/", response_model=List[QuestionOut], tags=["Champions - Questions"])
def list_questions(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    quiz_id: str | None = Query(None),
    subject_id: str | None = Query(None),
    active_only: bool = Query(True),
):
    query = db.query(Question)
    if quiz_id:
        query = query.filter(Question.quiz_id == quiz_id)
    if subject_id:
        query = query.filter(Question.subject_id == subject_id)
    if active_only:
        query = query.filter(Question.is_active == True)  # noqa: E712
    return query.offset(skip).limit(limit).all()


@router.get("/{question_id}", response_model=QuestionOut, tags=["Champions - Questions"])
def get_question(
    question_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    return q


@router.put("/{question_id}", response_model=QuestionOut, tags=["Champions - Questions"])
def update_question(
    question_id: str,
    q_in: QuestionUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    for field, value in q_in.model_dump(exclude_unset=True).items():
        setattr(q, field, value)
    db.add(q)
    db.commit()
    db.refresh(q)
    return q


# -------------------------------------------------------------- translations
@router.post(
    "/{question_id}/translations",
    response_model=QuestionTranslationOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Champions - Questions"],
)
def add_question_translation(
    question_id: str,
    t_in: QuestionTranslationCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    t = QuestionTranslation(**t_in.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    return t


@router.get(
    "/{question_id}/translations",
    response_model=List[QuestionTranslationOut],
    tags=["Champions - Questions"],
)
def list_question_translations(
    question_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    return (
        db.query(QuestionTranslation)
        .filter(QuestionTranslation.question_id == question_id)
        .all()
    )


# ---------------------------------------------------------------- answers
@router.post(
    "/{question_id}/answers",
    response_model=AnswerOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Champions - Questions"],
)
def add_answer(
    question_id: str,
    a_in: AnswerCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    a = Answer(**a_in.model_dump())
    db.add(a)
    db.commit()
    db.refresh(a)
    return a


@router.get(
    "/{question_id}/answers", response_model=List[AnswerOut], tags=["Champions - Questions"]
)
def list_answers(
    question_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    return db.query(Answer).filter(Answer.question_id == question_id).all()
