"""Pydantic schemas for SMART KIDS CHAMPIONS (integrated competition module)."""

from __future__ import annotations

from datetime import datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


# ---------------------------------------------------------------------------
# AgeCategory
# ---------------------------------------------------------------------------
class AgeCategoryBase(BaseModel):
    code: str
    name_ar: str
    name_fr: str
    name_en: str
    min_age: int
    max_age: int
    is_active: bool = True


class AgeCategoryCreate(AgeCategoryBase):
    pass


class AgeCategoryUpdate(BaseModel):
    name_ar: Optional[str] = None
    name_fr: Optional[str] = None
    name_en: Optional[str] = None
    min_age: Optional[int] = None
    max_age: Optional[int] = None
    is_active: Optional[bool] = None


class AgeCategoryOut(AgeCategoryBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# Subject
# ---------------------------------------------------------------------------
class SubjectBase(BaseModel):
    code: str
    name_ar: str
    name_fr: str
    name_en: str
    is_active: bool = True


class SubjectCreate(SubjectBase):
    pass


class SubjectUpdate(BaseModel):
    name_ar: Optional[str] = None
    name_fr: Optional[str] = None
    name_en: Optional[str] = None
    is_active: Optional[bool] = None


class SubjectOut(SubjectBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# Team
# ---------------------------------------------------------------------------
class TeamBase(BaseModel):
    team_code: str
    name_ar: str
    name_fr: str
    name_en: str
    municipality_id: UUID
    library_id: UUID
    age_category_id: UUID
    team_manager_id: Optional[UUID] = None
    is_eligible: bool = True
    is_active: bool = True


class TeamCreate(TeamBase):
    pass


class TeamUpdate(BaseModel):
    name_ar: Optional[str] = None
    name_fr: Optional[str] = None
    name_en: Optional[str] = None
    municipality_id: Optional[UUID] = None


# ---------------------------------------------------------------------------
# Competition
# ---------------------------------------------------------------------------
class CompetitionBase(BaseModel):
    competition_code: str
    title_ar: str
    title_fr: str
    title_en: str
    description_ar: Optional[str] = None
    description_fr: Optional[str] = None
    description_en: Optional[str] = None
    starts_at: datetime
    ends_at: datetime
    publication_period_days: int = 30
    is_published: bool = False
    is_active: bool = True


class CompetitionCreate(CompetitionBase):
    pass


class CompetitionUpdate(BaseModel):
    title_ar: Optional[str] = None
    title_fr: Optional[str] = None
    title_en: Optional[str] = None
    description_ar: Optional[str] = None
    description_fr: Optional[str] = None
    description_en: Optional[str] = None
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None
    publication_period_days: Optional[int] = None
    is_published: Optional[bool] = None
    is_active: Optional[bool] = None


class CompetitionOut(CompetitionBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# CompetitionCategory
# ---------------------------------------------------------------------------
class CompetitionCategoryBase(BaseModel):
    competition_id: UUID
    age_category_id: UUID
    subject_id: UUID
    max_questions: int = 20
    time_limit_minutes: Optional[int] = None
    weight: float = 1.0
    format_code: str = "quiz"
    format_config: Optional[dict] = None
    is_active: bool = True


class CompetitionCategoryCreate(CompetitionCategoryBase):
    pass


class CompetitionCategoryUpdate(BaseModel):
    max_questions: Optional[int] = None
    time_limit_minutes: Optional[int] = None
    weight: Optional[float] = None
    format_code: Optional[str] = None
    format_config: Optional[dict] = None
    is_active: Optional[bool] = None


class CompetitionCategoryOut(CompetitionCategoryBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID


# ---------------------------------------------------------------------------
# Quiz
# ---------------------------------------------------------------------------
class QuizBase(BaseModel):
    competition_id: UUID
    competition_category_id: UUID
    title_ar: str
    title_fr: str
    title_en: str
    version: int = 1
    package_signature: Optional[str] = None
    is_published: bool = False
    is_active: bool = True


class QuizCreate(QuizBase):
    pass


class QuizUpdate(BaseModel):
    title_ar: Optional[str] = None
    title_fr: Optional[str] = None
    title_en: Optional[str] = None
    version: Optional[int] = None
    package_signature: Optional[str] = None
    is_published: Optional[bool] = None
    is_active: Optional[bool] = None


class QuizOut(QuizBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    library_id: Optional[UUID] = None
    age_category_id: Optional[UUID] = None
    team_manager_id: Optional[UUID] = None
    is_eligible: Optional[bool] = None
    is_active: Optional[bool] = None


class TeamOut(TeamBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# TeamMember
# ---------------------------------------------------------------------------
class TeamMemberBase(BaseModel):
    team_id: UUID
    child_id: UUID
    is_active: bool = True


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberOut(TeamMemberBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    joined_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# Question
# ---------------------------------------------------------------------------
class QuestionBase(BaseModel):
    quiz_id: UUID
    subject_id: UUID
    question_type: str
    points: int = 10
    time_limit_seconds: Optional[int] = None
    media_url: Optional[str] = None
    correct_answer_payload: Optional[dict] = None
    sort_order: int = 0
    is_active: bool = True


class QuestionCreate(QuestionBase):
    pass


class QuestionUpdate(BaseModel):
    question_type: Optional[str] = None
    points: Optional[int] = None
    time_limit_seconds: Optional[int] = None
    media_url: Optional[str] = None
    correct_answer_payload: Optional[dict] = None
    sort_order: Optional[int] = None
    is_active: Optional[bool] = None


class QuestionOut(QuestionBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# QuestionTranslation
# ---------------------------------------------------------------------------
class QuestionTranslationBase(BaseModel):
    question_id: UUID
    language: str
    question_text: str
    options_payload: Optional[dict] = None
    is_active: bool = True


class QuestionTranslationCreate(QuestionTranslationBase):
    pass


class QuestionTranslationOut(QuestionTranslationBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# Answer
# ---------------------------------------------------------------------------
class AnswerBase(BaseModel):
    question_id: UUID
    answer_text: str
    is_correct: bool = False
    sort_order: int = 0
    is_active: bool = True


class AnswerCreate(AnswerBase):
    pass


class AnswerOut(AnswerBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID



# ---------------------------------------------------------------------------
# CompetitionSession
# ---------------------------------------------------------------------------
class CompetitionSessionBase(BaseModel):
    competition_id: UUID
    team_id: UUID
    device_id: UUID
    quiz_id: Optional[UUID] = None
    package_version: Optional[str] = None
    started_at: datetime
    ended_at: Optional[datetime] = None
    event_sequence_number: int = 0
    answers_payload: Optional[dict] = None
    sync_status: str = "offline"


class CompetitionSessionCreate(CompetitionSessionBase):
    pass


class CompetitionSessionUpdate(BaseModel):
    ended_at: Optional[datetime] = None
    event_sequence_number: Optional[int] = None
    answers_payload: Optional[dict] = None
    sync_status: Optional[str] = None
    is_validated: Optional[bool] = None
    validation_notes: Optional[str] = None


class CompetitionSessionOut(CompetitionSessionBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    session_code: str
    is_validated: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# ScoreRecord
# ---------------------------------------------------------------------------
class ScoreRecordBase(BaseModel):
    competition_id: UUID
    team_id: UUID
    session_id: Optional[UUID] = None
    age_category_id: UUID
    subject_id: Optional[UUID] = None
    raw_score: int = 0
    bonus_points: int = 0
    time_bonus: int = 0
    final_score: int = 0
    is_validated: bool = False


class ScoreRecordCreate(ScoreRecordBase):
    pass


class ScoreRecordUpdate(BaseModel):
    raw_score: Optional[int] = None
    bonus_points: Optional[int] = None
    time_bonus: Optional[int] = None
    final_score: Optional[int] = None
    is_validated: Optional[bool] = None
    validated_by: Optional[UUID] = None
    validated_at: Optional[datetime] = None


class ScoreRecordOut(ScoreRecordBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    validated_by: Optional[UUID] = None
    validated_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# TeamRanking
# ---------------------------------------------------------------------------
class TeamRankingBase(BaseModel):
    competition_id: UUID
    age_category_id: UUID
    team_id: UUID
    total_score: int = 0
    rank_position: int
    is_eligible: bool = True


class TeamRankingOut(TeamRankingBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    computed_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# MunicipalRanking
# ---------------------------------------------------------------------------
class MunicipalRankingBase(BaseModel):
    competition_id: UUID
    age_category_id: UUID
    municipality_id: UUID
    total_team_score: int = 0
    eligible_team_count: int = 0
    average_score: float = 0.0
    rank_position: int


class MunicipalRankingOut(MunicipalRankingBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    computed_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# Reward
# ---------------------------------------------------------------------------
class RewardBase(BaseModel):
    code: str
    name_ar: str
    name_fr: str
    name_en: str
    description_ar: Optional[str] = None
    description_fr: Optional[str] = None
    description_en: Optional[str] = None
    reward_type: str
    level: str = "participation"
    image_url: Optional[str] = None
    is_active: bool = True


class RewardCreate(RewardBase):
    pass


class RewardOut(RewardBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# Certificate
# ---------------------------------------------------------------------------
class CertificateBase(BaseModel):
    certificate_code: str
    recipient_type: str
    recipient_id: UUID
    reward_id: Optional[UUID] = None
    competition_id: UUID
    title_ar: str
    title_fr: str
    title_en: str
    pdf_url: Optional[str] = None
    issued_at: datetime
    is_active: bool = True


class CertificateCreate(CertificateBase):
    pass


class CertificateOut(CertificateBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: Optional[datetime] = None
