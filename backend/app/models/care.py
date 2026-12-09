from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, UUIDTimestampMixin, utc_now


class Routine(Base, UUIDTimestampMixin):
    """Daily or recurring routine for an ageing parent."""

    __tablename__ = "routines"

    parent_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    scheduled_time: Mapped[str] = mapped_column(String(20), nullable=False)  # HH:MM
    frequency: Mapped[str] = mapped_column(String(30), default="daily", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class Medication(Base, UUIDTimestampMixin):
    """Medication schedule (separate from confirmed completion logs)."""

    __tablename__ = "medications"

    parent_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    dosage: Mapped[str] = mapped_column(String(120), nullable=False)
    schedule_time: Mapped[str] = mapped_column(String(20), nullable=False)  # HH:MM
    instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class MedicationLog(Base, UUIDTimestampMixin):
    """Tracks reminders vs. explicit user-confirmed medication completions."""

    __tablename__ = "medication_logs"

    medication_id: Mapped[str] = mapped_column(
        ForeignKey("medications.id", ondelete="CASCADE"), nullable=False, index=True
    )
    parent_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status: Mapped[str] = mapped_column(
        String(30), nullable=False
    )  # reminded | confirmed_taken | skipped
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    logged_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )


class CheckIn(Base, UUIDTimestampMixin):
    """Daily mood and energy check-in recorded by or for a parent."""

    __tablename__ = "check_ins"

    parent_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    mood: Mapped[str] = mapped_column(
        String(30), nullable=False
    )  # great | good | okay | low | unwell
    energy_level: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
