from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, resolve_authorized_parent_id
from app.database.session import get_db
from app.models.care import Medication, MedicationLog
from app.models.user import User
from app.schemas.care import (
    MedicationCreate,
    MedicationLogCreate,
    MedicationLogRead,
    MedicationRead,
    MedicationUpdate,
)
from app.services.care_service import record_activity

router = APIRouter(prefix="/medications", tags=["Medications"])


def _to_med_read(med: Medication, db: Session) -> MedicationRead:
    now = datetime.now(UTC)
    today_start = datetime(now.year, now.month, now.day, tzinfo=UTC)
    today_logs = db.scalars(
        select(MedicationLog).where(
            MedicationLog.medication_id == med.id,
            MedicationLog.logged_at >= today_start,
        )
    ).all()
    reminder_sent_today = any(log.status == "reminded" for log in today_logs)
    confirmed_today = any(log.status == "confirmed_taken" for log in today_logs)
    return MedicationRead(
        id=med.id,
        parent_id=med.parent_id,
        name=med.name,
        dosage=med.dosage,
        schedule_time=med.schedule_time,
        instructions=med.instructions,
        is_active=med.is_active,
        reminder_sent_today=reminder_sent_today,
        confirmed_today=confirmed_today,
    )


@router.get("", response_model=list[MedicationRead])
def list_medications(
    parent_id: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MedicationRead]:
    """List active medication schedules for the authorized parent."""
    target_parent_id = resolve_authorized_parent_id(current_user, parent_id, db)
    meds = db.scalars(
        select(Medication)
        .where(Medication.parent_id == target_parent_id, Medication.is_active.is_(True))
        .order_by(Medication.schedule_time.asc())
    ).all()
    return [_to_med_read(m, db) for m in meds]


@router.post("", response_model=MedicationRead, status_code=status.HTTP_201_CREATED)
def create_medication(
    payload: MedicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MedicationRead:
    """Create a medication schedule."""
    target_parent_id = resolve_authorized_parent_id(current_user, payload.parent_id, db)
    med = Medication(
        parent_id=target_parent_id,
        name=payload.name.strip(),
        dosage=payload.dosage.strip(),
        schedule_time=payload.schedule_time,
        instructions=payload.instructions,
    )
    db.add(med)
    db.flush()
    record_activity(
        db=db,
        user_id=current_user.id,
        parent_id=target_parent_id,
        action="medication_scheduled",
        entity_type="medication",
        entity_id=med.id,
        details={"name": med.name, "dosage": med.dosage},
    )
    db.commit()
    db.refresh(med)
    return _to_med_read(med, db)


@router.patch("/{med_id}", response_model=MedicationRead)
def update_medication(
    med_id: str,
    payload: MedicationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MedicationRead:
    """Update a medication schedule."""
    med = db.get(Medication, med_id)
    if not med or not med.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medication not found")
    resolve_authorized_parent_id(current_user, med.parent_id, db)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(med, field, value)
    db.add(med)
    db.commit()
    db.refresh(med)
    return _to_med_read(med, db)


@router.post("/{med_id}/remind", response_model=MedicationLogRead)
def record_medication_reminder(
    med_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MedicationLogRead:
    """Record that a reminder was issued (distinct from user-confirmed completion)."""
    med = db.get(Medication, med_id)
    if not med or not med.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medication not found")
    resolve_authorized_parent_id(current_user, med.parent_id, db)

    log = MedicationLog(
        medication_id=med.id,
        parent_id=med.parent_id,
        status="reminded",
        notes="Scheduled reminder dispatched",
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return MedicationLogRead(
        id=log.id,
        medication_id=log.medication_id,
        medication_name=med.name,
        status=log.status,
        notes=log.notes,
        logged_at=log.logged_at,
    )


@router.post("/{med_id}/confirm", response_model=MedicationLogRead)
def confirm_medication_log(
    med_id: str,
    payload: MedicationLogCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MedicationLogRead:
    """Record an explicit user-confirmed medication intake or skip."""
    med = db.get(Medication, med_id)
    if not med or not med.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medication not found")
    resolve_authorized_parent_id(current_user, med.parent_id, db)

    log = MedicationLog(
        medication_id=med.id,
        parent_id=med.parent_id,
        status=payload.status,
        notes=payload.notes,
    )
    db.add(log)
    db.flush()
    record_activity(
        db=db,
        user_id=current_user.id,
        parent_id=med.parent_id,
        action=f"medication_{payload.status}",
        entity_type="medication",
        entity_id=med.id,
        details={"name": med.name, "status": payload.status},
    )
    db.commit()
    db.refresh(log)
    return MedicationLogRead(
        id=log.id,
        medication_id=log.medication_id,
        medication_name=med.name,
        status=log.status,
        notes=log.notes,
        logged_at=log.logged_at,
    )


@router.get("/logs", response_model=list[MedicationLogRead])
def list_medication_logs(
    parent_id: str | None = Query(default=None),
    limit: int = Query(default=30, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MedicationLogRead]:
    """List medication reminder and confirmation history."""
    target_parent_id = resolve_authorized_parent_id(current_user, parent_id, db)
    logs = db.scalars(
        select(MedicationLog)
        .where(MedicationLog.parent_id == target_parent_id)
        .order_by(MedicationLog.logged_at.desc())
        .limit(limit)
    ).all()
    med_names = {
        m.id: m.name
        for m in db.scalars(
            select(Medication).where(Medication.parent_id == target_parent_id)
        ).all()
    }
    return [
        MedicationLogRead(
            id=log.id,
            medication_id=log.medication_id,
            medication_name=med_names.get(log.medication_id),
            status=log.status,
            notes=log.notes,
            logged_at=log.logged_at,
        )
        for log in logs
    ]
