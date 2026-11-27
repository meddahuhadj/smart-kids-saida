import uuid
from datetime import datetime
from typing import List

from sqlalchemy import DateTime, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, created_at, is_active, updated_at, uuid_pk


class Municipality(Base):
    __tablename__ = "municipalities"

    id: Mapped[uuid_pk]
    name_ar: Mapped[str] = mapped_column(String(200), nullable=False)
    name_fr: Mapped[str] = mapped_column(String(200), nullable=False)
    name_en: Mapped[str] = mapped_column(String(200), nullable=False)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    governorate: Mapped[str] = mapped_column(String(100), default="Saïda", nullable=False)
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    libraries: Mapped[List["Library"]] = relationship(
        "Library", back_populates="municipality", cascade="all, delete-orphan"
    )
    devices: Mapped[List["Device"]] = relationship(
        "Device", back_populates="municipality", cascade="all, delete-orphan"
    )
    children: Mapped[List["Child"]] = relationship(
        "Child", back_populates="municipality", cascade="all, delete-orphan"
    )

    def name(self, lang: str = "ar") -> str:
        return getattr(self, f"name_{lang}", self.name_ar) or self.name_ar

    def __repr__(self) -> str:
        return f"<Municipality(code={self.code})>"


class Library(Base):
    __tablename__ = "libraries"

    id: Mapped[uuid_pk]
    name_ar: Mapped[str] = mapped_column(String(200), nullable=False)
    name_fr: Mapped[str] = mapped_column(String(200), nullable=False)
    name_en: Mapped[str] = mapped_column(String(200), nullable=False)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    municipality_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("municipalities.id", ondelete="CASCADE"), nullable=False
    )
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    library_type: Mapped[str] = mapped_column(String(50), default="participating", nullable=False)
    supervisor_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    municipality: Mapped["Municipality"] = relationship("Municipality", back_populates="libraries")
    supervisor = relationship("User", foreign_keys=[supervisor_id])
    devices: Mapped[List["Device"]] = relationship(
        "Device", back_populates="library", cascade="all, delete-orphan"
    )
    children: Mapped[List["Child"]] = relationship(
        "Child", back_populates="library", cascade="all, delete-orphan"
    )

    def name(self, lang: str = "ar") -> str:
        return getattr(self, f"name_{lang}", self.name_ar) or self.name_ar

    def __repr__(self) -> str:
        return f"<Library(code={self.code})>"



class Device(Base):
    __tablename__ = "devices"

    id: Mapped[uuid_pk]
    uuid: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    device_code: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    municipality_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("municipalities.id", ondelete="CASCADE"), nullable=False
    )
    library_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("libraries.id", ondelete="CASCADE"), nullable=False
    )
    android_version: Mapped[str | None] = mapped_column(String(50), nullable=True)
    app_version: Mapped[str | None] = mapped_column(String(50), nullable=True)
    last_sync_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    connection_status: Mapped[str] = mapped_column(String(20), default="offline", nullable=False)
    activation_status: Mapped[str] = mapped_column(String(20), default="inactive", nullable=False)
    registered_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    last_heartbeat: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    municipality: Mapped["Municipality"] = relationship("Municipality", back_populates="devices")
    library: Mapped["Library"] = relationship("Library", back_populates="devices")

    def __repr__(self) -> str:
        return f"<Device(code={self.device_code})>"


class Child(Base):
    __tablename__ = "children"

    id: Mapped[uuid_pk]
    child_code: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    birth_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    municipality_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("municipalities.id", ondelete="CASCADE"), nullable=False
    )
    library_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("libraries.id", ondelete="CASCADE"), nullable=False
    )
    guardian_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    guardian_phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    consent_given: Mapped[bool] = mapped_column(default=False, nullable=False)
    consent_date: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    is_active: Mapped[is_active]
    created_at: Mapped[created_at]
    updated_at: Mapped[updated_at]

    municipality: Mapped["Municipality"] = relationship("Municipality", back_populates="children")
    library: Mapped["Library"] = relationship("Library", back_populates="children")

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}"

    def __repr__(self) -> str:
        return f"<Child(code={self.child_code})>"
