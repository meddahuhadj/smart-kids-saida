"""SMART KIDS SAÏDA — Digital Library domain models (integrated module)."""

from __future__ import annotations

from typing import List, Optional

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, Boolean, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, created_at, is_active, updated_at, uuid_pk
class Author(Base):
    __tablename__ = "authors"

    id: Mapped[uuid_pk]
    name_ar: Mapped[str] = mapped_column(String(200), nullable=False)
    name_fr: Mapped[str] = mapped_column(String(200), nullable=False)
    name_en: Mapped[str] = mapped_column(String(200), nullable=False)
    bio_ar: Mapped[str | None] = mapped_column(Text, nullable=True)
    bio_fr: Mapped[str | None] = mapped_column(Text, nullable=True)
    bio_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    books: Mapped[List["Book"]] = relationship(
        "Book", back_populates="author", cascade="all, delete-orphan"
    )
    documents: Mapped[List["Document"]] = relationship(
        "Document", back_populates="author", cascade="all, delete-orphan"
    )

    def name(self, lang: str = "ar") -> str:
        return getattr(self, f"name_{lang}", self.name_ar) or self.name_ar

    def __repr__(self) -> str:
class Category(Base):
    __tablename__ = "categories"

    id: Mapped[uuid_pk]
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    name_ar: Mapped[str] = mapped_column(String(200), nullable=False)
    name_fr: Mapped[str] = mapped_column(String(200), nullable=False)
    name_en: Mapped[str] = mapped_column(String(200), nullable=False)
    parent_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("categories.id", ondelete="SET NULL"), nullable=True
    )
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    parent: Mapped["Category | None"] = relationship(
        "Category", foreign_keys=[parent_id], remote_side=[id]
    )
    books: Mapped[List["Book"]] = relationship(
        "Book", back_populates="category", cascade="all, delete-orphan"
    )
    documents: Mapped[List["Document"]] = relationship(
        "Document", back_populates="category", cascade="all, delete-orphan"
    )

    def name(self, lang: str = "ar") -> str:
        return getattr(self, f"name_{lang}", self.name_ar) or self.name_ar

    def __repr__(self) -> str:
        return f"<Category(code={self.code})>"
class Book(Base):
    __tablename__ = "books"

    id: Mapped[uuid_pk]
    title_ar: Mapped[str] = mapped_column(String(300), nullable=False)
    title_fr: Mapped[str] = mapped_column(String(300), nullable=False)
    title_en: Mapped[str] = mapped_column(String(300), nullable=False)
    description_ar: Mapped[str | None] = mapped_column(Text, nullable=True)
    description_fr: Mapped[str | None] = mapped_column(Text, nullable=True)
    description_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    isbn: Mapped[str | None] = mapped_column(String(20), nullable=True)
    publisher: Mapped[str | None] = mapped_column(String(200), nullable=True)
    publication_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    language: Mapped[str] = mapped_column(String(20), default="ar", nullable=False)
    cover_image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    file_path: Mapped[str | None] = mapped_column(String(500), nullable=True)
    file_size_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    download_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    view_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    requires_permission: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    age_category_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("age_categories.id", ondelete="SET NULL"), nullable=True
    )
    author_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("authors.id", ondelete="SET NULL"), nullable=True
    )
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("categories.id", ondelete="SET NULL"), nullable=True
    )
    library_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("libraries.id", ondelete="CASCADE"), nullable=False
    )
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    author: Mapped["Author | None"] = relationship("Author", foreign_keys=[author_id])
    category: Mapped["Category | None"] = relationship("Category", foreign_keys=[category_id])
    age_category: Mapped["AgeCategory | None"] = relationship("AgeCategory", foreign_keys=[age_category_id])
    library = relationship("Library", foreign_keys=[library_id])
    readings: Mapped[List["ReadingHistory"]] = relationship(
        "ReadingHistory", back_populates="book", cascade="all, delete-orphan"
    )

    def title(self, lang: str = "ar") -> str:
        return getattr(self, f"title_{lang}", self.title_ar) or self.title_ar

    def description(self, lang: str = "ar") -> str:
        return getattr(self, f"description_{lang}", self.description_ar) or self.description_ar or ""

    def __repr__(self) -> str:
        return f"<Book(id={self.id}, title={self.title_ar})>"
class Document(Base):
    __tablename__ = "documents"

    id: Mapped[uuid_pk]
    title_ar: Mapped[str] = mapped_column(String(300), nullable=False)
    title_fr: Mapped[str] = mapped_column(String(300), nullable=False)
    title_en: Mapped[str] = mapped_column(String(300), nullable=False)
    description_ar: Mapped[str | None] = mapped_column(Text, nullable=True)
    description_fr: Mapped[str | None] = mapped_column(Text, nullable=True)
    description_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    mime_subtype: Mapped[str | None] = mapped_column(String(50), nullable=True)
    checksum: Mapped[str | None] = mapped_column(String(64), nullable=True)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    requires_permission: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    download_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    view_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_offline_capable: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    library_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("libraries.id", ondelete="CASCADE"), nullable=False
    )
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("categories.id", ondelete="SET NULL"), nullable=True
    )
    author_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("authors.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    author: Mapped["Author | None"] = relationship("Author", foreign_keys=[author_id])
    category: Mapped["Category | None"] = relationship("Category", foreign_keys=[category_id])
    library = relationship("Library", foreign_keys=[library_id])
    readings: Mapped[List["ReadingHistory"]] = relationship(
        "ReadingHistory", back_populates="document", cascade="all, delete-orphan"
    )

    def title(self, lang: str = "ar") -> str:
        return getattr(self, f"title_{lang}", self.title_ar) or self.title_ar

    def description(self, lang: str = "ar") -> str:
        return getattr(self, f"description_{lang}", self.description_ar) or self.description_ar or ""

    def __repr__(self) -> str:
        return f"<Document(id={self.id}, title_ar={self.title_ar})>"
class ReadingHistory(Base):
    __tablename__ = "reading_history"

    id: Mapped[uuid_pk]
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    book_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("books.id", ondelete="SET NULL"), nullable=True
    )
    document_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True
    )
    progress_percentage: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_read_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    times_read: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    rating: Mapped[int | None] = mapped_column(Integer, nullable=True)
    is_favorite: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    time_spent_seconds: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    user = relationship("User", foreign_keys=[user_id])
    book = relationship("Book", back_populates="readings", foreign_keys=[book_id])
    document = relationship("Document", back_populates="readings", foreign_keys=[document_id])

    def __repr__(self) -> str:
        return f"<ReadingHistory(user_id={self.user_id}, progress={self.progress_percentage}%)>"
