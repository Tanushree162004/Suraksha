from datetime import UTC, datetime
from typing import Any

from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.care import CheckIn, Medication, MedicationLog, Routine
from app.models.safety import ApprovalRequest
from app.services.care_service import (
    build_daily_summary,
    record_activity,
    trigger_safety_alert,
)


class CreateRoutineArgs(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    scheduled_time: str = Field(default="08:00", max_length=20)
    frequency: str = Field(default="daily", max_length=30)


class ProposeApprovalArgs(BaseModel):
    action_type: str = Field(min_length=2, max_length=80)
    summary: str = Field(min_length=4, max_length=500)
    payload: dict[str, Any] = Field(default_factory=dict)


def tool_list_routines(db: Session, parent_id: str) -> list[dict[str, Any]]:
    routines = db.scalars(
        select(Routine)
        .where(Routine.parent_id == parent_id, Routine.is_active.is_(True))
        .order_by(Routine.scheduled_time.asc())
    ).all()
    today_start = datetime(
        datetime.now(UTC).year, datetime.now(UTC).month, datetime.now(UTC).day, tzinfo=UTC
    )
    return [
        {
            "id": r.id,
            "title": r.title,
            "scheduled_time": r.scheduled_time,
            "frequency": r.frequency,
            "completed_today": bool(
                r.last_completed_at and r.last_completed_at.replace(tzinfo=UTC) >= today_start
            ),
        }
        for r in routines
    ]


def tool_create_routine(
    db: Session,
    actor_user_id: str,
    parent_id: str,
    args: CreateRoutineArgs,
) -> dict[str, Any]:
    routine = Routine(
        parent_id=parent_id,
        title=args.title.strip(),
        scheduled_time=args.scheduled_time,
        frequency=args.frequency,
    )
    db.add(routine)
    db.flush()
    record_activity(
        db=db,
        user_id=actor_user_id,
        parent_id=parent_id,
        action="agent_created_routine",
        entity_type="routine",
        entity_id=routine.id,
        details={"title": routine.title, "scheduled_time": routine.scheduled_time},
    )
    return {
        "id": routine.id,
        "title": routine.title,
        "scheduled_time": routine.scheduled_time,
        "frequency": routine.frequency,
    }


def tool_complete_routine(
    db: Session,
    actor_user_id: str,
    parent_id: str,
    routine_title_hint: str | None = None,
) -> dict[str, Any] | None:
    routines = db.scalars(
        select(Routine).where(Routine.parent_id == parent_id, Routine.is_active.is_(True))
    ).all()
    target: Routine | None = None
    if routine_title_hint:
        hint = routine_title_hint.lower()
        target = next((r for r in routines if hint in r.title.lower()), None)
    if not target and routines:
        target = routines[0]
    if not target:
        return None
    target.last_completed_at = datetime.now(UTC)
    db.add(target)
    record_activity(
        db=db,
        user_id=actor_user_id,
        parent_id=parent_id,
        action="agent_completed_routine",
        entity_type="routine",
        entity_id=target.id,
        details={"title": target.title},
    )
    return {"id": target.id, "title": target.title, "completed_today": True}


def tool_list_medications(db: Session, parent_id: str) -> list[dict[str, Any]]:
    meds = db.scalars(
        select(Medication)
        .where(Medication.parent_id == parent_id, Medication.is_active.is_(True))
        .order_by(Medication.schedule_time.asc())
    ).all()
    today_start = datetime(
        datetime.now(UTC).year, datetime.now(UTC).month, datetime.now(UTC).day, tzinfo=UTC
    )
    result = []
    for med in meds:
        logs = db.scalars(
            select(MedicationLog).where(
                MedicationLog.medication_id == med.id,
                MedicationLog.logged_at >= today_start,
            )
        ).all()
        result.append(
            {
                "id": med.id,
                "name": med.name,
                "dosage": med.dosage,
                "schedule_time": med.schedule_time,
                "reminder_sent_today": any(x.status == "reminded" for x in logs),
                "confirmed_today": any(x.status == "confirmed_taken" for x in logs),
            }
        )
    return result


def tool_confirm_medication(
    db: Session,
    actor_user_id: str,
    parent_id: str,
    med_name_hint: str | None = None,
) -> dict[str, Any] | None:
    meds = db.scalars(
        select(Medication).where(Medication.parent_id == parent_id, Medication.is_active.is_(True))
    ).all()
    target: Medication | None = None
    if med_name_hint:
        hint = med_name_hint.lower()
        target = next((m for m in meds if hint in m.name.lower()), None)
    if not target and meds:
        target = meds[0]
    if not target:
        return None
    log = MedicationLog(
        medication_id=target.id,
        parent_id=parent_id,
        status="confirmed_taken",
        notes="Confirmed via AI Companion",
    )
    db.add(log)
    db.flush()
    record_activity(
        db=db,
        user_id=actor_user_id,
        parent_id=parent_id,
        action="agent_confirmed_medication",
        entity_type="medication",
        entity_id=target.id,
        details={"name": target.name, "status": "confirmed_taken"},
    )
    return {
        "medication_id": target.id,
        "name": target.name,
        "dosage": target.dosage,
        "status": "confirmed_taken",
    }


def tool_record_check_in(
    db: Session,
    actor_user_id: str,
    parent_id: str,
    mood: str,
    energy_level: int = 3,
    notes: str | None = None,
) -> dict[str, Any]:
    entry = CheckIn(parent_id=parent_id, mood=mood, energy_level=energy_level, notes=notes)
    db.add(entry)
    db.flush()
    record_activity(
        db=db,
        user_id=actor_user_id,
        parent_id=parent_id,
        action="agent_recorded_check_in",
        entity_type="check_in",
        entity_id=entry.id,
        details={"mood": mood, "energy_level": energy_level},
    )
    return {"id": entry.id, "mood": entry.mood, "energy_level": entry.energy_level}


def tool_trigger_safety_alert(
    db: Session,
    actor_user_id: str,
    parent_id: str,
    message: str,
    severity: str = "high",
) -> dict[str, Any]:
    alert = trigger_safety_alert(
        db=db,
        parent_id=parent_id,
        actor_user_id=actor_user_id,
        severity=severity,
        source="agent",
        message=message,
    )
    return {
        "id": alert.id,
        "severity": alert.severity,
        "escalation_level": alert.escalation_level,
        "notification_status": alert.notification_status,
        "status": alert.status,
    }


def tool_get_daily_summary(db: Session, parent_id: str) -> dict[str, Any]:
    summary = build_daily_summary(db=db, parent_id=parent_id)
    latest = summary.get("latest_check_in")
    return {
        "date": summary["date"],
        "parent_name": summary["parent_name"],
        "routines_completed": summary["routines_completed"],
        "routines_total": summary["routines_total"],
        "medications_confirmed": summary["medications_confirmed"],
        "medications_total": summary["medications_total"],
        "latest_mood": latest.mood if latest else None,
        "open_alerts_count": summary["open_alerts_count"],
        "narrative_summary": summary["narrative_summary"],
    }


def tool_create_approval_request(
    db: Session,
    parent_id: str,
    conversation_id: str | None,
    args: ProposeApprovalArgs,
) -> dict[str, Any]:
    approval = ApprovalRequest(
        parent_id=parent_id,
        conversation_id=conversation_id,
        action_type=args.action_type,
        summary=args.summary,
        payload=args.payload,
        status="pending",
    )
    db.add(approval)
    db.flush()
    return {
        "id": approval.id,
        "parent_id": approval.parent_id,
        "conversation_id": approval.conversation_id,
        "action_type": approval.action_type,
        "summary": approval.summary,
        "payload": approval.payload,
        "status": approval.status,
        "created_at": approval.created_at.isoformat(),
    }
