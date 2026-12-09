from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, resolve_authorized_parent_id
from app.database.session import get_db
from app.models.care import Routine
from app.models.user import User
from app.schemas.care import RoutineCreate, RoutineRead, RoutineUpdate
from app.services.care_service import record_activity

router = APIRouter(prefix="/routines", tags=["Routines"])


def _to_routine_read(routine: Routine) -> RoutineRead:
    now = datetime.now(UTC)
    today_start = datetime(now.year, now.month, now.day, tzinfo=UTC)
    completed_today = bool(
        routine.last_completed_at and routine.last_completed_at.replace(tzinfo=UTC) >= today_start
    )
    return RoutineRead(
        id=routine.id,
        parent_id=routine.parent_id,
        title=routine.title,
        description=routine.description,
        scheduled_time=routine.scheduled_time,
        frequency=routine.frequency,
        is_active=routine.is_active,
        completed_today=completed_today,
        last_completed_at=routine.last_completed_at,
    )


@router.get("", response_model=list[RoutineRead])
def list_routines(
    parent_id: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RoutineRead]:
    """List active routines for the authorized parent."""
    target_parent_id = resolve_authorized_parent_id(current_user, parent_id, db)
    routines = db.scalars(
        select(Routine)
        .where(Routine.parent_id == target_parent_id, Routine.is_active.is_(True))
        .order_by(Routine.scheduled_time.asc())
    ).all()
    return [_to_routine_read(r) for r in routines]


@router.post("", response_model=RoutineRead, status_code=status.HTTP_201_CREATED)
def create_routine(
    payload: RoutineCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RoutineRead:
    """Create a routine for the authorized parent."""
    target_parent_id = resolve_authorized_parent_id(current_user, payload.parent_id, db)
    routine = Routine(
        parent_id=target_parent_id,
        title=payload.title.strip(),
        description=payload.description,
        scheduled_time=payload.scheduled_time,
        frequency=payload.frequency,
    )
    db.add(routine)
    db.flush()
    record_activity(
        db=db,
        user_id=current_user.id,
        parent_id=target_parent_id,
        action="routine_created",
        entity_type="routine",
        entity_id=routine.id,
        details={"title": routine.title},
    )
    db.commit()
    db.refresh(routine)
    return _to_routine_read(routine)


@router.patch("/{routine_id}", response_model=RoutineRead)
def update_routine(
    routine_id: str,
    payload: RoutineUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RoutineRead:
    """Update a routine owned by the authorized parent."""
    routine = db.get(Routine, routine_id)
    if not routine or not routine.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Routine not found")
    resolve_authorized_parent_id(current_user, routine.parent_id, db)

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(routine, field, value)
    db.add(routine)
    db.commit()
    db.refresh(routine)
    return _to_routine_read(routine)


@router.post("/{routine_id}/complete", response_model=RoutineRead)
def complete_routine(
    routine_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RoutineRead:
    """Mark a routine completed for today."""
    routine = db.get(Routine, routine_id)
    if not routine or not routine.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Routine not found")
    resolve_authorized_parent_id(current_user, routine.parent_id, db)

    routine.last_completed_at = datetime.now(UTC)
    db.add(routine)
    record_activity(
        db=db,
        user_id=current_user.id,
        parent_id=routine.parent_id,
        action="routine_completed",
        entity_type="routine",
        entity_id=routine.id,
        details={"title": routine.title},
    )
    db.commit()
    db.refresh(routine)
    return _to_routine_read(routine)


@router.delete("/{routine_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_routine(
    routine_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Soft-deactivate a routine owned by the authorized parent."""
    routine = db.get(Routine, routine_id)
    if not routine or not routine.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Routine not found")
    resolve_authorized_parent_id(current_user, routine.parent_id, db)

    routine.is_active = False
    db.add(routine)
    record_activity(
        db=db,
        user_id=current_user.id,
        parent_id=routine.parent_id,
        action="routine_deleted",
        entity_type="routine",
        entity_id=routine.id,
        details={"title": routine.title},
    )
    db.commit()
