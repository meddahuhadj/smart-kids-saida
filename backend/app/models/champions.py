"""SMART KIDS CHAMPIONS — competition domain models (integrated module).

All tables share the central PostgreSQL database and reuse users,
municipalities, libraries, devices, and children foreign keys. No
independent Champions database is created.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import List

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, Numeric, Boolean, func
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, created_at, is_active, updated_at, uuid_pk


class AgeCategory(Base):
    """Configurable age range for competition teams (e.g. 7-9, 10-12, 13-15)."""

    __tablename__ = "age_categories"

    id: Mapped[uuid_pk]
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    name_ar: Mapped[str] = mapped_column(String(200), nullable=False)
    name_fr: Mapped[str] = mapped_column(String(200), nullable=False)
    name_en: Mapped[str] = mapped_column(String(200), nullable=False)
    min_age: Mapped[int] = mapped_column(Integer, nullable=False)
    max_age: Mapped[int] = mapped_column(Integer, nullable=False)
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    teams: Mapped[List["Team"]] = relationship(
        "Team", back_populates="age_category", cascade="all, delete-orphan"
    )
    competition_categories: Mapped[List["CompetitionCategory"]] = relationship(
        "CompetitionCategory", back_populates="age_category", cascade="all, delete-orphan"
    )

    def name(self, lang: str = "ar") -> str:
        return getattr(self, f"name_{lang}", self.name_ar) or self.name_ar

    def __repr__(self) -> str:
        return f"<AgeCategory(code={self.code})>"


class Subject(Base):
    """Educational discipline for competition questions."""

    __tablename__ = "subjects"

    id: Mapped[uuid_pk]
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    name_ar: Mapped[str] = mapped_column(String(200), nullable=False)
    name_fr: Mapped[str] = mapped_column(String(200), nullable=False)
    name_en: Mapped[str] = mapped_column(String(200), nullable=False)
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]

    competitions: Mapped[List["CompetitionCategory"]] = relationship(
        "CompetitionCategory", back_populates="subject", cascade="all, delete-orphan"
    )
    questions: Mapped[List["Question"]] = relationship(
        "Question", back_populates="subject", cascade="all, delete-orphan"
    )

    def name(self, lang: str = "ar") -> str:
        return getattr(self, f"name_{lang}", self.name_ar) or self.name_ar

    def __repr__(self) -> str:
        return f"<Subject(code={self.code})>"


class Team(Base):
    """One eligible team per age category per municipality."""

    __tablename__ = "teams"

    id: Mapped[uuid_pk]
    team_code: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    name_ar: Mapped[str] = mapped_column(String(200), nullable=False)
    name_fr: Mapped[str] = mapped_column(String(200), nullable=False)
    name_en: Mapped[str] = mapped_column(String(200), nullable=False)
    municipality_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("municipalities.id", ondelete="CASCADE"), nullable=False
    )
    library_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("libraries.id", ondelete="CASCADE"), nullable=False
    )
    age_category_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("age_categories.id", ondelete="CASCADE"), nullable=False
    )
    team_manager_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    is_eligible: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    municipality = relationship("Municipality", foreign_keys=[municipality_id])
    library = relationship("Library", foreign_keys=[library_id])
    age_category: Mapped["AgeCategory"] = relationship("AgeCategory", back_populates="teams")
    team_manager = relationship("User", foreign_keys=[team_manager_id])
    members: Mapped[List["TeamMember"]] = relationship(
        "TeamMember", back_populates="team", cascade="all, delete-orphan"
    )
    sessions: Mapped[List["CompetitionSession"]] = relationship(
        "CompetitionSession", back_populates="team", cascade="all, delete-orphan"
    )
    rankings: Mapped[List["TeamRanking"]] = relationship(
        "TeamRanking", back_populates="team", cascade="all, delete-orphan"
    )

    def name(self, lang: str = "ar") -> str:
        return getattr(self, f"name_{lang}", self.name_ar) or self.name_ar

    def __repr__(self) -> str:
        return f"<Team(code={self.team_code})>"


class TeamMember(Base):
    """Child participants assigned to a competition team."""

    __tablename__ = "team_members"

    id: Mapped[uuid_pk]
    team_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("teams.id", ondelete="CASCADE"), nullable=False
    )
    child_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("children.id", ondelete="CASCADE"), nullable=False
    )
    joined_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    is_active: Mapped[is_active]

    team: Mapped["Team"] = relationship("Team", back_populates="members")
    child = relationship("Child", foreign_keys=[child_id])

    def __repr__(self) -> str:
        return f"<TeamMember(team_id={self.team_id}, child_id={self.child_id})>"




class Competition(Base):
    """Monthly competition instance."""

    __tablename__ = "competitions"

    id: Mapped[uuid_pk]
    competition_code: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    title_ar: Mapped[str] = mapped_column(String(300), nullable=False)
    title_fr: Mapped[str] = mapped_column(String(300), nullable=False)
    title_en: Mapped[str] = mapped_column(String(300), nullable=False)
    description_ar: Mapped[str | None] = mapped_column(Text, nullable=True)
    description_fr: Mapped[str | None] = mapped_column(Text, nullable=True)
    description_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    publication_period_days: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    is_published: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    competition_categories: Mapped[List["CompetitionCategory"]] = relationship(
        "CompetitionCategory", back_populates="competition", cascade="all, delete-orphan"
    )
    quizzes: Mapped[List["Quiz"]] = relationship(
        "Quiz", back_populates="competition", cascade="all, delete-orphan"
    )
    sessions: Mapped[List["CompetitionSession"]] = relationship(
        "CompetitionSession", back_populates="competition", cascade="all, delete-orphan"
    )
    municipal_rankings: Mapped[List["MunicipalRanking"]] = relationship(
        "MunicipalRanking", back_populates="competition", cascade="all, delete-orphan"
    )

    def title(self, lang: str = "ar") -> str:
        return getattr(self, f"title_{lang}", self.title_ar) or self.title_ar

    def description(self, lang: str = "ar") -> str:
        return getattr(self, f"description_{lang}", self.description_ar) or self.description_ar or ""

    def __repr__(self) -> str:
        return f"<Competition(code={self.competition_code})>"


class CompetitionCategory(Base):
    """Links a competition to eligible age categories and subjects."""

    __tablename__ = "competition_categories"

    id: Mapped[uuid_pk]
    competition_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("competitions.id", ondelete="CASCADE"), nullable=False
    )
    age_category_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("age_categories.id", ondelete="CASCADE"), nullable=False
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False
    )
    max_questions: Mapped[int] = mapped_column(Integer, default=20, nullable=False)
    time_limit_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    weight: Mapped[float] = mapped_column(Numeric(4, 2), default=1.0, nullable=False)
    format_code: Mapped[str] = mapped_column(String(50), default="quiz", nullable=False)
    format_config: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    is_active: Mapped[is_active]

    competition: Mapped["Competition"] = relationship("Competition", back_populates="competition_categories")
    age_category: Mapped["AgeCategory"] = relationship("AgeCategory", back_populates="competition_categories")
    subject: Mapped["Subject"] = relationship("Subject", back_populates="competitions")
    quizzes: Mapped[List["Quiz"]] = relationship(
        "Quiz", back_populates="competition_category", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<CompetitionCategory(id={self.id})>"


class Quiz(Base):
    """A quiz (question set) for a competition category."""

    __tablename__ = "quizzes"

    id: Mapped[uuid_pk]
    competition_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("competitions.id", ondelete="CASCADE"), nullable=False
    )
    competition_category_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("competition_categories.id", ondelete="CASCADE"), nullable=False
    )
    title_ar: Mapped[str] = mapped_column(String(300), nullable=False)
    title_fr: Mapped[str] = mapped_column(String(300), nullable=False)
    title_en: Mapped[str] = mapped_column(String(300), nullable=False)
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    package_signature: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_published: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    competition: Mapped["Competition"] = relationship("Competition", back_populates="quizzes")
    competition_category: Mapped["CompetitionCategory"] = relationship(
        "CompetitionCategory", back_populates="quizzes"
    )
    questions: Mapped[List["Question"]] = relationship(
        "Question", back_populates="quiz", cascade="all, delete-orphan"
    )

    def title(self, lang: str = "ar") -> str:
        return getattr(self, f"title_{lang}", self.title_ar) or self.title_ar

    def __repr__(self) -> str:
        return f"<Quiz(id={self.id})>"


class Question(Base):
    """A competition question with multilingual translations and configurable format."""

    __tablename__ = "questions"

    id: Mapped[uuid_pk]
    quiz_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False
    )
    question_type: Mapped[str] = mapped_column(String(50), nullable=False)  # single_choice, multiple_choice, true_false, numeric, matching, ordering, image, audio
    points: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    time_limit_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    media_url: Mapped[str | None] = mapped_column(String(500), nullable=True)  # image/audio for image/audio questions
    correct_answer_payload: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    quiz: Mapped["Quiz"] = relationship("Quiz", back_populates="questions")
    subject: Mapped["Subject"] = relationship("Subject", back_populates="questions")
    translations: Mapped[List["QuestionTranslation"]] = relationship(
        "QuestionTranslation", back_populates="question", cascade="all, delete-orphan"
    )
    answers: Mapped[List["Answer"]] = relationship(
        "Answer", back_populates="question", cascade="all, delete-orphan"
    )
    responses: Mapped[List["ParticipantResponse"]] = relationship(
        "ParticipantResponse", back_populates="question", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Question(id={self.id}, type={self.question_type})>"


class QuestionTranslation(Base):
    """Translated question text per supported language."""

    __tablename__ = "question_translations"

    id: Mapped[uuid_pk]
    question_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("questions.id", ondelete="CASCADE"), nullable=False
    )
    language: Mapped[str] = mapped_column(String(10), nullable=False)  # ar, fr, en
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    options_payload: Mapped[dict | None] = mapped_column(JSONB, nullable=True)  # choices for single/multiple choice
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]

    question: Mapped["Question"] = relationship("Question", back_populates="translations")

    __table_args__ = (
        # Ensure one translation per question per language
    )

    def __repr__(self) -> str:
        return f"<QuestionTranslation(question_id={self.question_id}, lang={self.language})>"


class Answer(Base):
    """Predefined answer option for a question (used by auto-scoring)."""

    __tablename__ = "answers"

    id: Mapped[uuid_pk]
    question_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("questions.id", ondelete="CASCADE"), nullable=False
    )
    answer_text: Mapped[str] = mapped_column(String(500), nullable=False)
    is_correct: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[is_active]

    question: Mapped["Question"] = relationship("Question", back_populates="answers")

    def __repr__(self) -> str:
        return f"<Answer(id={self.id}, correct={self.is_correct})>"



class CompetitionSession(Base):
    """Offline-capable participation session per team per competition."""

    __tablename__ = "competition_sessions"

    id: Mapped[uuid_pk]
    session_code: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    competition_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("competitions.id", ondelete="CASCADE"), nullable=False
    )
    team_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("teams.id", ondelete="CASCADE"), nullable=False
    )
    device_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("devices.id", ondelete="CASCADE"), nullable=False
    )
    quiz_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("quizzes.id", ondelete="SET NULL"), nullable=True
    )
    package_version: Mapped[str | None] = mapped_column(String(100), nullable=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    event_sequence_number: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    answers_payload: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    sync_status: Mapped[str] = mapped_column(String(20), default="offline", nullable=False)
    is_validated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    validation_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    competition: Mapped["Competition"] = relationship("Competition", back_populates="sessions")
    team: Mapped["Team"] = relationship("Team", back_populates="sessions")
    device = relationship("Device", foreign_keys=[device_id])
    quiz: Mapped["Quiz"] = relationship("Quiz", foreign_keys=[quiz_id])
    responses: Mapped[List["ParticipantResponse"]] = relationship(
        "ParticipantResponse", back_populates="session", cascade="all, delete-orphan"
    )
    score_records: Mapped[List["ScoreRecord"]] = relationship(
        "ScoreRecord", back_populates="session", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<CompetitionSession(code={self.session_code}, sync={self.sync_status})>"



class ParticipantResponse(Base):
    """Individual child's answer to a question within a session."""

    __tablename__ = "participant_responses"

    id: Mapped[uuid_pk]
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("competition_sessions.id", ondelete="CASCADE"), nullable=False
    )
    child_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("children.id", ondelete="CASCADE"), nullable=False
    )
    question_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("questions.id", ondelete="CASCADE"), nullable=False
    )
    answer_payload: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    is_correct: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    points_earned: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    answered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    event_sequence_number: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    session: Mapped["CompetitionSession"] = relationship("CompetitionSession", back_populates="responses")
    child = relationship("Child", foreign_keys=[child_id])
    question: Mapped["Question"] = relationship("Question", back_populates="responses")

    def __repr__(self) -> str:
        return f"<ParticipantResponse(session_id={self.session_id}, question_id={self.question_id})>"


class ScoreRecord(Base):
    """Officially validated score for a team in a competition/category."""

    __tablename__ = "score_records"

    id: Mapped[uuid_pk]
    competition_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("competitions.id", ondelete="CASCADE"), nullable=False
    )
    team_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("teams.id", ondelete="CASCADE"), nullable=False
    )
    session_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("competition_sessions.id", ondelete="SET NULL"), nullable=True
    )
    age_category_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("age_categories.id", ondelete="CASCADE"), nullable=False
    )
    subject_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="SET NULL"), nullable=True
    )
    raw_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    bonus_points: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    time_bonus: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    final_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_validated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    validated_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    validated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    competition = relationship("Competition", foreign_keys=[competition_id])
    team: Mapped["Team"] = relationship("Team", foreign_keys=[team_id])
    session: Mapped["CompetitionSession"] = relationship("CompetitionSession", back_populates="score_records")
    age_category: Mapped["AgeCategory"] = relationship("AgeCategory", foreign_keys=[age_category_id])
    subject = relationship("Subject", foreign_keys=[subject_id])
    validator = relationship("User", foreign_keys=[validated_by])

    def __repr__(self) -> str:
        return f"<ScoreRecord(team_id={self.team_id}, final_score={self.final_score})>"



class TeamRanking(Base):
    """Per-team ranking within a competition and age category."""

    __tablename__ = "team_rankings"

    id: Mapped[uuid_pk]
    competition_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("competitions.id", ondelete="CASCADE"), nullable=False
    )
    age_category_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("age_categories.id", ondelete="CASCADE"), nullable=False
    )
    team_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("teams.id", ondelete="CASCADE"), nullable=False
    )
    total_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    rank_position: Mapped[int] = mapped_column(Integer, nullable=False)
    is_eligible: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    computed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    is_active: Mapped[is_active]

    competition = relationship("Competition", foreign_keys=[competition_id])
    age_category: Mapped["AgeCategory"] = relationship("AgeCategory", foreign_keys=[age_category_id])
    team: Mapped["Team"] = relationship("Team", foreign_keys=[team_id])

    def __repr__(self) -> str:
        return f"<TeamRanking(team_id={self.team_id}, rank={self.rank_position})>"


class MunicipalRanking(Base):
    """Municipality score = sum of eligible team scores / number of eligible teams."""

    __tablename__ = "municipal_rankings"

    id: Mapped[uuid_pk]
    competition_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("competitions.id", ondelete="CASCADE"), nullable=False
    )
    age_category_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("age_categories.id", ondelete="CASCADE"), nullable=False
    )
    municipality_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("municipalities.id", ondelete="CASCADE"), nullable=False
    )
    total_team_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    eligible_team_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    average_score: Mapped[float] = mapped_column(Numeric(10, 2), default=0, nullable=False)
    rank_position: Mapped[int] = mapped_column(Integer, nullable=False)
    computed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    is_active: Mapped[is_active]

    competition = relationship("Competition", foreign_keys=[competition_id])
    age_category: Mapped["AgeCategory"] = relationship("AgeCategory", foreign_keys=[age_category_id])
    municipality = relationship("Municipality", foreign_keys=[municipality_id])

    def __repr__(self) -> str:
        return f"<MunicipalRanking(municipality_id={self.municipality_id}, avg={self.average_score})>"


class Reward(Base):
    """Digital medals, badges, trophies awarded to children/teams/municipalities."""

    __tablename__ = "rewards"

    id: Mapped[uuid_pk]
    code: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    name_ar: Mapped[str] = mapped_column(String(200), nullable=False)
    name_fr: Mapped[str] = mapped_column(String(200), nullable=False)
    name_en: Mapped[str] = mapped_column(String(200), nullable=False)
    description_ar: Mapped[str | None] = mapped_column(Text, nullable=True)
    description_fr: Mapped[str | None] = mapped_column(Text, nullable=True)
    description_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    reward_type: Mapped[str] = mapped_column(String(50), nullable=False)  # medal, badge, trophy, certificate
    level: Mapped[str] = mapped_column(String(50), default="participation", nullable=False)
    image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]

    def name(self, lang: str = "ar") -> str:
        return getattr(self, f"name_{lang}", self.name_ar) or self.name_ar

    def __repr__(self) -> str:
        return f"<Reward(code={self.code})>"


class Certificate(Base):
    """Printable certificate in Arabic, French, English."""

    __tablename__ = "certificates"

    id: Mapped[uuid_pk]
    certificate_code: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    recipient_type: Mapped[str] = mapped_column(String(50), nullable=False)  # child, team, municipality
    recipient_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False)
    reward_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("rewards.id", ondelete="SET NULL"), nullable=True
    )
    competition_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("competitions.id", ondelete="CASCADE"), nullable=False
    )
    title_ar: Mapped[str] = mapped_column(String(300), nullable=False)
    title_fr: Mapped[str] = mapped_column(String(300), nullable=False)
    title_en: Mapped[str] = mapped_column(String(300), nullable=False)
    pdf_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    issued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]

    reward = relationship("Reward", foreign_keys=[reward_id])
    competition = relationship("Competition", foreign_keys=[competition_id])

    def title(self, lang: str = "ar") -> str:
        return getattr(self, f"title_{lang}", self.title_ar) or self.title_ar

    def __repr__(self) -> str:
        return f"<Certificate(code={self.certificate_code})>"
