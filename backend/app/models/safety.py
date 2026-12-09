from datetime import datetime
from typing import Any

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, UUIDTimestampMixin


class SafetyAlert(Base, UUIDTimestampMixin):
    """Deterministic safety alert & escalation log."""

    __tablename__ = "alerts"

    parent_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    severity: Mapped[str] = mapped_column(
        String(20), nullable=False
    )  # low | medium | high | critical
    status: Mapped[str] = mapped_column(
        String(20), default="open", nullable=False
    )  # open | acknowledged | resolved
    source: Mapped[str] = mapped_column(String(30), default="sos_button", nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    escalation_level: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    notification_status: Mapped[str] = mapped_column(
        String(120), default="in_app_logged_external_unconfigured", nullable=False
    )
    acknowledged_by: Mapped[str | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    acknowledged_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class ApprovalRequest(Base, UUIDTimestampMixin):
    """Human-in-the-Loop approval gate for consequential agent actions."""

    __tablename__ = "approvals"

    parent_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    conversation_id: Mapped[str | None] = mapped_column(
        ForeignKey("conversations.id", ondelete="SET NULL"), nullable=True, index=True
    )
    action_type: Mapped[str] = mapped_column(String(80), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    payload: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), default="pending", nullable=False
    )  # pending | approved | rejected
    decided_by: Mapped[str | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
