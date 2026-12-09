from sqlalchemy import Boolean, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, UUIDTimestampMixin


class User(Base, UUIDTimestampMixin):
    """Registered parent or caregiver account."""

    __tablename__ = "users"

    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False, index=True)  # parent | caregiver
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    preferred_language: Mapped[str] = mapped_column(String(10), default="en", nullable=False)
    emergency_contact_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    emergency_contact_phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class CaregiverLink(Base, UUIDTimestampMixin):
    """Authorized link between an ageing parent and a caregiver."""

    __tablename__ = "caregiver_links"
    __table_args__ = (Index("ix_caregiver_links_parent_caregiver", "parent_id", "caregiver_id"),)

    parent_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    caregiver_id: Mapped[str | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    relationship_label: Mapped[str] = mapped_column(
        String(80), default="Family Caregiver", nullable=False
    )
    invite_code: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), default="pending", nullable=False
    )  # pending | active | revoked
    can_approve_actions: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    parent: Mapped[User] = relationship("User", foreign_keys=[parent_id])
    caregiver: Mapped[User | None] = relationship("User", foreign_keys=[caregiver_id])
