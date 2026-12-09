from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, resolve_authorized_parent_id
from app.database.session import get_db
from app.models.care import CheckIn
from app.models.user import User
from app.schemas.care import CheckInCreate, CheckInRead
from app.services.care_service import record_activity, trigger_safety_alert

router = APIRouter(prefix="/check-ins", tags=["Check-Ins"])


@router.get("", response_model=list[CheckInRead])
def list_check_ins(
    parent_id: str | None = Query(default=None),
    limit: int = Query(default=30, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CheckInRead]:
    """List daily wellness check-ins for the authorized parent."""
    target_parent_id = resolve_authorized_parent_id(current_user, parent_id, db)
    rows = db.scalars(
        select(CheckIn)
        .where(CheckIn.parent_id == target_parent_id)
        .order_by(CheckIn.created_at.desc())
        .limit(limit)
    ).all()
    return [CheckInRead.model_validate(row) for row in rows]


@router.post("", response_model=CheckInRead, status_code=status.HTTP_201_CREATED)
def create_check_in(
    payload: CheckInCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CheckInRead:
    """Record a wellness check-in; deterministically alert caregivers if mood is unwell."""
    target_parent_id = resolve_authorized_parent_id(current_user, payload.parent_id, db)
    entry = CheckIn(
        parent_id=target_parent_id,
        mood=payload.mood,
        energy_level=payload.energy_level,
        notes=payload.notes,
    )
    db.add(entry)
    db.flush()

    record_activity(
        db=db,
        user_id=current_user.id,
        parent_id=target_parent_id,
        action="check_in_recorded",
        entity_type="check_in",
        entity_id=entry.id,
        details={"mood": entry.mood, "energy_level": entry.energy_level},
    )

    if entry.mood == "unwell":
        trigger_safety_alert(
            db=db,
            parent_id=target_parent_id,
            actor_user_id=current_user.id,
            severity="medium",
            source="system",
            message=(
                f"Parent reported feeling unwell during check-in "
                f"(energy {entry.energy_level}/5)."
            ),
        )

    db.commit()
    db.refresh(entry)
    return CheckInRead.model_validate(entry)
