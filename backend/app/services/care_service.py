from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.agent import ActivityLog
from app.models.care import CheckIn, Medication, MedicationLog, Routine
from app.models.safety import ApprovalRequest, SafetyAlert
from app.models.user import CaregiverLink, User


def _utc_today_start() -> datetime:
    now = datetime.now(UTC)
    return datetime(now.year, now.month, now.day, tzinfo=UTC)


def record_activity(
    db: Session,
    user_id: str,
    parent_id: str,
    action: str,
    entity_type: str,
    entity_id: str | None = None,
    details: dict[str, Any] | None = None,
) -> ActivityLog:
    """Persist an auditable activity log entry."""
    entry = ActivityLog(
        user_id=user_id,
        parent_id=parent_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details or {},
    )
    db.add(entry)
    return entry


def trigger_safety_alert(
    db: Session,
    parent_id: str,
    actor_user_id: str,
    severity: str,
    source: str,
    message: str,
) -> SafetyAlert:
    """
    Deterministically record a safety alert, compute escalation level,
    and determine notification dispatch status without relying solely on an LLM.
    """
    settings = get_settings()
    recent_cutoff = datetime.now(UTC) - timedelta(hours=24)

    open_recent_count = len(
        db.scalars(
            select(SafetyAlert).where(
                SafetyAlert.parent_id == parent_id,
                SafetyAlert.status == "open",
                SafetyAlert.created_at >= recent_cutoff,
            )
        ).all()
    )

    base_level = {"low": 1, "medium": 1, "high": 2, "critical": 3}.get(severity, 2)
    escalation_level = min(3, base_level + (1 if open_recent_count >= 1 else 0))

    active_links = db.scalars(
        select(CaregiverLink).where(
            CaregiverLink.parent_id == parent_id,
            CaregiverLink.status == "active",
        )
    ).all()

    if settings.SMS_CONFIGURED or settings.SMTP_CONFIGURED:
        channels = []
        if settings.SMS_CONFIGURED:
            channels.append("sms")
        if settings.SMTP_CONFIGURED:
            channels.append("email")
        notification_status = f"dispatched_in_app_and_{'_'.join(channels)}"
    elif active_links:
        notification_status = (
            f"in_app_alert_created_for_{len(active_links)}_caregiver(s)_external_unconfigured"
        )
    else:
        notification_status = "in_app_logged_no_active_caregiver_linked"

    alert = SafetyAlert(
        parent_id=parent_id,
        severity=severity,
        status="open",
        source=source,
        message=message,
        escalation_level=escalation_level,
        notification_status=notification_status,
    )
    db.add(alert)
    db.flush()

    record_activity(
        db=db,
        user_id=actor_user_id,
        parent_id=parent_id,
        action="safety_alert_triggered",
        entity_type="safety_alert",
        entity_id=alert.id,
        details={
            "severity": severity,
            "escalation_level": escalation_level,
            "notification_status": notification_status,
            "source": source,
        },
    )
    return alert


def build_daily_summary(db: Session, parent_id: str) -> dict[str, Any]:
    """Build deterministic daily wellness summary for a parent."""
    today_start = _utc_today_start()
    parent = db.get(User, parent_id)
    parent_name = parent.full_name if parent else "Parent"

    routines = db.scalars(
        select(Routine).where(Routine.parent_id == parent_id, Routine.is_active.is_(True))
    ).all()
    routines_completed = sum(
        1
        for r in routines
        if r.last_completed_at is not None
        and r.last_completed_at.replace(tzinfo=UTC) >= today_start
    )

    meds = db.scalars(
        select(Medication).where(Medication.parent_id == parent_id, Medication.is_active.is_(True))
    ).all()
    confirmed_logs = db.scalars(
        select(MedicationLog).where(
            MedicationLog.parent_id == parent_id,
            MedicationLog.status == "confirmed_taken",
            MedicationLog.logged_at >= today_start,
        )
    ).all()
    confirmed_med_ids = {log.medication_id for log in confirmed_logs}
    medications_confirmed = sum(1 for m in meds if m.id in confirmed_med_ids)

    latest_check_in = db.scalars(
        select(CheckIn).where(CheckIn.parent_id == parent_id).order_by(CheckIn.created_at.desc())
    ).first()

    open_alerts_count = len(
        db.scalars(
            select(SafetyAlert).where(
                SafetyAlert.parent_id == parent_id,
                SafetyAlert.status == "open",
            )
        ).all()
    )

    mood_text = (
        f"Latest check-in mood was '{latest_check_in.mood}' "
        f"(energy {latest_check_in.energy_level}/5)."
        if latest_check_in
        else "No wellness check-in recorded yet today."
    )
    alert_text = (
        f"There are {open_alerts_count} open safety alert(s) needing attention."
        if open_alerts_count > 0
        else "No open safety alerts."
    )
    narrative = (
        f"{parent_name} has completed {routines_completed} of {len(routines)} active routines and "
        f"confirmed {medications_confirmed} of {len(meds)} scheduled medications today. "
        f"{mood_text} {alert_text}"
    )

    return {
        "date": today_start.date().isoformat(),
        "parent_name": parent_name,
        "routines_completed": routines_completed,
        "routines_total": len(routines),
        "medications_confirmed": medications_confirmed,
        "medications_total": len(meds),
        "latest_check_in": latest_check_in,
        "open_alerts_count": open_alerts_count,
        "narrative_summary": narrative,
    }


def execute_approved_action(
    db: Session,
    approval: ApprovalRequest,
    decider_id: str,
) -> dict[str, Any]:
    """Execute a HITL-approved consequential action deterministically."""
    payload = approval.payload or {}
    action_type = approval.action_type

    if action_type == "delete_routine":
        routine_id = payload.get("routine_id")
        routine = db.get(Routine, routine_id) if routine_id else None
        if routine and routine.parent_id == approval.parent_id:
            routine.is_active = False
            db.add(routine)
            return {"status": "executed", "detail": f"Deactivated routine '{routine.title}'"}
        return {"status": "noop", "detail": "Routine not found"}

    if action_type == "update_medication":
        med_id = payload.get("medication_id")
        med = db.get(Medication, med_id) if med_id else None
        if med and med.parent_id == approval.parent_id:
            for field in ("dosage", "schedule_time", "instructions"):
                if field in payload and payload[field] is not None:
                    setattr(med, field, payload[field])
            db.add(med)
            return {"status": "executed", "detail": f"Updated medication '{med.name}'"}
        return {"status": "noop", "detail": "Medication not found"}

    if action_type == "notify_caregiver":
        alert = trigger_safety_alert(
            db=db,
            parent_id=approval.parent_id,
            actor_user_id=decider_id,
            severity=str(payload.get("severity", "medium")),
            source="agent",
            message=str(payload.get("message", approval.summary)),
        )
        return {
            "status": "executed",
            "alert_id": alert.id,
            "detail": "Caregiver notification logged",
        }

    record_activity(
        db=db,
        user_id=decider_id,
        parent_id=approval.parent_id,
        action=f"approved_{action_type}",
        entity_type="approval",
        entity_id=approval.id,
        details=payload,
    )
    return {"status": "executed", "detail": f"Approved action '{action_type}' recorded"}
