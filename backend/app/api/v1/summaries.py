from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, resolve_authorized_parent_id
from app.database.session import get_db
from app.models.agent import ActivityLog
from app.models.user import User
from app.schemas.care import ActivityLogRead, DailySummaryRead
from app.services.care_service import build_daily_summary

router = APIRouter(tags=["Summaries & Activity"])


@router.get("/summaries/today", response_model=DailySummaryRead)
def get_today_summary(
    parent_id: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DailySummaryRead:
    """Return today's deterministic daily wellness summary."""
    target_parent_id = resolve_authorized_parent_id(current_user, parent_id, db)
    data = build_daily_summary(db=db, parent_id=target_parent_id)
    return DailySummaryRead(**data)


@router.get("/activity", response_model=list[ActivityLogRead])
def list_activity_logs(
    parent_id: str | None = Query(default=None),
    limit: int = Query(default=30, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ActivityLogRead]:
    """List recent audit activity records for the authorized parent."""
    target_parent_id = resolve_authorized_parent_id(current_user, parent_id, db)
    logs = db.scalars(
        select(ActivityLog)
        .where(ActivityLog.parent_id == target_parent_id)
        .order_by(ActivityLog.created_at.desc())
        .limit(limit)
    ).all()
    return [ActivityLogRead.model_validate(entry) for entry in logs]
