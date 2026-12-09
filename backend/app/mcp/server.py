import argparse
from collections.abc import Callable
from datetime import UTC, datetime
from typing import Any, Literal

from fastapi import HTTPException
from jwt import InvalidTokenError
from mcp.server.mcpserver import MCPServer
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy.orm import Session

from app.agents.tools.suraksha_tools import tool_list_medications, tool_list_routines
from app.api.deps import resolve_authorized_parent_id
from app.core.config import get_settings
from app.core.security import decode_access_token
from app.database.session import SessionLocal
from app.models.care import CheckIn, Routine
from app.models.safety import ApprovalRequest
from app.models.user import User
from app.services.care_service import (
    build_daily_summary,
    record_activity,
    trigger_safety_alert,
)

settings = get_settings()
mcp_server = MCPServer(
    name=settings.MCP_SERVER_NAME,
    instructions=(
        "Suraksha MCP Server exposing validated, JWT-authorized elder-care tools. "
        "Every tool requires a valid JWT auth_token and enforces parent/caregiver ownership."
    ),
)

# Allow tests to inject a custom session factory (e.g., isolated SQLite test DB)
_session_factory: Callable[[], Session] = SessionLocal


def set_mcp_session_factory(factory: Callable[[], Session]) -> None:
    global _session_factory
    _session_factory = factory


def _authenticate_and_authorize(
    auth_token: str,
    requested_parent_id: str | None,
    db: Session,
) -> tuple[User, str]:
    """Authenticate caller via JWT and enforce resource-level parent ownership."""
    if not auth_token or not auth_token.strip():
        raise PermissionError("Missing JWT auth_token")
    token = auth_token.removeprefix("Bearer ").strip()
    try:
        payload = decode_access_token(token)
        user_id = payload.get("sub")
        if not user_id:
            raise ValueError("Missing sub claim")
    except (InvalidTokenError, ValueError) as exc:
        raise PermissionError("Invalid or expired JWT auth_token") from exc

    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise PermissionError("Authenticated user not found or inactive")

    try:
        authorized_parent_id = resolve_authorized_parent_id(user, requested_parent_id, db)
    except HTTPException as exc:
        raise PermissionError(str(exc.detail)) from exc

    return user, authorized_parent_id


class _CreateReminderInput(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    scheduled_time: str = Field(min_length=3, max_length=20)
    frequency: str = Field(default="daily", max_length=30)
    description: str | None = Field(default=None, max_length=1000)


class _UpdateReminderInput(BaseModel):
    routine_id: str = Field(min_length=1, max_length=64)
    title: str | None = Field(default=None, min_length=2, max_length=160)
    scheduled_time: str | None = Field(default=None, min_length=3, max_length=20)
    frequency: str | None = Field(default=None, max_length=30)


class _CheckInInput(BaseModel):
    mood: Literal["great", "good", "okay", "low", "unwell"]
    energy_level: int = Field(default=3, ge=1, le=5)
    notes: str | None = Field(default=None, max_length=1000)


class _SafetyAlertInput(BaseModel):
    message: str = Field(min_length=2, max_length=1000)
    severity: Literal["low", "medium", "high", "critical"] = "high"


@mcp_server.tool()
def create_reminder(
    auth_token: str,
    title: str,
    scheduled_time: str,
    frequency: str = "daily",
    description: str | None = None,
    parent_id: str | None = None,
) -> dict[str, Any]:
    """Create a validated daily routine reminder for the authorized parent."""
    try:
        validated = _CreateReminderInput(
            title=title,
            scheduled_time=scheduled_time,
            frequency=frequency,
            description=description,
        )
    except ValidationError as exc:
        return {"ok": False, "error": f"Validation error: {exc.errors()}"}

    db = _session_factory()
    try:
        user, target_parent_id = _authenticate_and_authorize(auth_token, parent_id, db)
        routine = Routine(
            parent_id=target_parent_id,
            title=validated.title.strip(),
            scheduled_time=validated.scheduled_time,
            frequency=validated.frequency,
            description=validated.description,
        )
        db.add(routine)
        db.flush()
        record_activity(
            db=db,
            user_id=user.id,
            parent_id=target_parent_id,
            action="mcp_create_reminder",
            entity_type="routine",
            entity_id=routine.id,
            details={"title": routine.title},
        )
        db.commit()
        return {
            "ok": True,
            "routine": {
                "id": routine.id,
                "parent_id": routine.parent_id,
                "title": routine.title,
                "scheduled_time": routine.scheduled_time,
                "frequency": routine.frequency,
            },
        }
    except PermissionError as exc:
        return {"ok": False, "error": str(exc)}
    finally:
        db.close()


@mcp_server.tool()
def list_reminders(
    auth_token: str,
    parent_id: str | None = None,
) -> dict[str, Any]:
    """List active routines and medication schedules for the authorized parent."""
    db = _session_factory()
    try:
        _, target_parent_id = _authenticate_and_authorize(auth_token, parent_id, db)
        return {
            "ok": True,
            "parent_id": target_parent_id,
            "routines": tool_list_routines(db, target_parent_id),
            "medications": tool_list_medications(db, target_parent_id),
        }
    except PermissionError as exc:
        return {"ok": False, "error": str(exc)}
    finally:
        db.close()


@mcp_server.tool()
def update_reminder(
    auth_token: str,
    routine_id: str,
    title: str | None = None,
    scheduled_time: str | None = None,
    frequency: str | None = None,
) -> dict[str, Any]:
    """Update an existing routine reminder after verifying ownership."""
    try:
        validated = _UpdateReminderInput(
            routine_id=routine_id,
            title=title,
            scheduled_time=scheduled_time,
            frequency=frequency,
        )
    except ValidationError as exc:
        return {"ok": False, "error": f"Validation error: {exc.errors()}"}

    db = _session_factory()
    try:
        routine = db.get(Routine, validated.routine_id)
        if not routine or not routine.is_active:
            return {"ok": False, "error": "Routine not found"}
        user, _ = _authenticate_and_authorize(auth_token, routine.parent_id, db)

        if validated.title is not None:
            routine.title = validated.title.strip()
        if validated.scheduled_time is not None:
            routine.scheduled_time = validated.scheduled_time
        if validated.frequency is not None:
            routine.frequency = validated.frequency

        db.add(routine)
        record_activity(
            db=db,
            user_id=user.id,
            parent_id=routine.parent_id,
            action="mcp_update_reminder",
            entity_type="routine",
            entity_id=routine.id,
        )
        db.commit()
        return {
            "ok": True,
            "routine": {
                "id": routine.id,
                "title": routine.title,
                "scheduled_time": routine.scheduled_time,
                "frequency": routine.frequency,
            },
        }
    except PermissionError as exc:
        return {"ok": False, "error": str(exc)}
    finally:
        db.close()


@mcp_server.tool()
def complete_routine(
    auth_token: str,
    routine_id: str,
) -> dict[str, Any]:
    """Mark a routine completed today after verifying ownership."""
    db = _session_factory()
    try:
        routine = db.get(Routine, routine_id)
        if not routine or not routine.is_active:
            return {"ok": False, "error": "Routine not found"}
        user, _ = _authenticate_and_authorize(auth_token, routine.parent_id, db)

        routine.last_completed_at = datetime.now(UTC)
        db.add(routine)
        record_activity(
            db=db,
            user_id=user.id,
            parent_id=routine.parent_id,
            action="mcp_complete_routine",
            entity_type="routine",
            entity_id=routine.id,
        )
        db.commit()
        return {
            "ok": True,
            "routine_id": routine.id,
            "title": routine.title,
            "completed_today": True,
        }
    except PermissionError as exc:
        return {"ok": False, "error": str(exc)}
    finally:
        db.close()


@mcp_server.tool()
def record_check_in(
    auth_token: str,
    mood: str,
    energy_level: int = 3,
    notes: str | None = None,
    parent_id: str | None = None,
) -> dict[str, Any]:
    """Record a daily wellness check-in; deterministically alert on 'unwell'."""
    try:
        validated = _CheckInInput(mood=mood, energy_level=energy_level, notes=notes)  # type: ignore[arg-type]
    except ValidationError as exc:
        return {"ok": False, "error": f"Validation error: {exc.errors()}"}

    db = _session_factory()
    try:
        user, target_parent_id = _authenticate_and_authorize(auth_token, parent_id, db)
        entry = CheckIn(
            parent_id=target_parent_id,
            mood=validated.mood,
            energy_level=validated.energy_level,
            notes=validated.notes,
        )
        db.add(entry)
        db.flush()
        record_activity(
            db=db,
            user_id=user.id,
            parent_id=target_parent_id,
            action="mcp_record_check_in",
            entity_type="check_in",
            entity_id=entry.id,
            details={"mood": entry.mood, "energy_level": entry.energy_level},
        )
        alert_id = None
        if entry.mood == "unwell":
            alert = trigger_safety_alert(
                db=db,
                parent_id=target_parent_id,
                actor_user_id=user.id,
                severity="medium",
                source="system",
                message=f"Check-in reported unwell (energy {entry.energy_level}/5).",
            )
            alert_id = alert.id
        db.commit()
        return {
            "ok": True,
            "check_in": {
                "id": entry.id,
                "mood": entry.mood,
                "energy_level": entry.energy_level,
            },
            "alert_triggered_id": alert_id,
        }
    except PermissionError as exc:
        return {"ok": False, "error": str(exc)}
    finally:
        db.close()


@mcp_server.tool()
def create_safety_alert(
    auth_token: str,
    message: str,
    severity: str = "high",
    parent_id: str | None = None,
) -> dict[str, Any]:
    """Create a deterministic safety alert and compute escalation level."""
    try:
        validated = _SafetyAlertInput(message=message, severity=severity)  # type: ignore[arg-type]
    except ValidationError as exc:
        return {"ok": False, "error": f"Validation error: {exc.errors()}"}

    db = _session_factory()
    try:
        user, target_parent_id = _authenticate_and_authorize(auth_token, parent_id, db)
        alert = trigger_safety_alert(
            db=db,
            parent_id=target_parent_id,
            actor_user_id=user.id,
            severity=validated.severity,
            source="agent",
            message=validated.message.strip(),
        )
        db.commit()
        return {
            "ok": True,
            "alert": {
                "id": alert.id,
                "severity": alert.severity,
                "escalation_level": alert.escalation_level,
                "notification_status": alert.notification_status,
                "status": alert.status,
            },
        }
    except PermissionError as exc:
        return {"ok": False, "error": str(exc)}
    finally:
        db.close()


@mcp_server.tool()
def get_daily_summary(
    auth_token: str,
    parent_id: str | None = None,
) -> dict[str, Any]:
    """Retrieve today's deterministic wellness summary for the authorized parent."""
    db = _session_factory()
    try:
        _, target_parent_id = _authenticate_and_authorize(auth_token, parent_id, db)
        summary = build_daily_summary(db=db, parent_id=target_parent_id)
        latest = summary.get("latest_check_in")
        return {
            "ok": True,
            "summary": {
                "date": summary["date"],
                "parent_name": summary["parent_name"],
                "routines_completed": summary["routines_completed"],
                "routines_total": summary["routines_total"],
                "medications_confirmed": summary["medications_confirmed"],
                "medications_total": summary["medications_total"],
                "latest_mood": latest.mood if latest else None,
                "open_alerts_count": summary["open_alerts_count"],
                "narrative_summary": summary["narrative_summary"],
            },
        }
    except PermissionError as exc:
        return {"ok": False, "error": str(exc)}
    finally:
        db.close()


@mcp_server.tool()
def notify_caregiver(
    auth_token: str,
    message: str,
    require_approval: bool = True,
    parent_id: str | None = None,
) -> dict[str, Any]:
    """Notify linked caregivers or queue a HITL approval request before sending."""
    if not message or len(message.strip()) < 2:
        return {"ok": False, "error": "Notification message must be at least 2 characters"}

    db = _session_factory()
    try:
        user, target_parent_id = _authenticate_and_authorize(auth_token, parent_id, db)
        if require_approval:
            approval = ApprovalRequest(
                parent_id=target_parent_id,
                action_type="notify_caregiver",
                summary=f"Caregiver update: {message.strip()[:200]}",
                payload={"severity": "low", "message": message.strip()},
                status="pending",
            )
            db.add(approval)
            db.commit()
            return {
                "ok": True,
                "status": "awaiting_approval",
                "approval_id": approval.id,
            }

        alert = trigger_safety_alert(
            db=db,
            parent_id=target_parent_id,
            actor_user_id=user.id,
            severity="low",
            source="agent",
            message=message.strip(),
        )
        db.commit()
        return {
            "ok": True,
            "status": "sent_in_app",
            "alert_id": alert.id,
            "notification_status": alert.notification_status,
        }
    except PermissionError as exc:
        return {"ok": False, "error": str(exc)}
    finally:
        db.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the standalone Suraksha MCP server.")
    parser.add_argument(
        "--transport",
        choices=["stdio", "sse", "streamable-http"],
        default="stdio",
        help="MCP transport protocol",
    )
    args = parser.parse_args()
    mcp_server.run(transport=args.transport)


if __name__ == "__main__":
    main()
