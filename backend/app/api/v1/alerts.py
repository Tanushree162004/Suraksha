from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, resolve_authorized_parent_id
from app.core.config import get_settings
from app.database.session import get_db
from app.models.safety import SafetyAlert
from app.models.user import User
from app.schemas.care import SafetyAlertCreate, SafetyAlertRead
from app.services.care_service import record_activity, trigger_safety_alert

router = APIRouter(prefix="/alerts", tags=["Safety Alerts"])


@router.get("/channels")
def get_notification_channels(
    current_user: User = Depends(get_current_user),
) -> dict[str, bool | str]:
    """Report actual configured status of external notification channels."""
    settings = get_settings()
    return {
        "in_app": True,
        "sms_configured": settings.SMS_CONFIGURED,
        "smtp_configured": settings.SMTP_CONFIGURED,
        "summary": (
            "In-app alerts are active. External SMS/Email providers are not configured."
            if not (settings.SMS_CONFIGURED or settings.SMTP_CONFIGURED)
            else "In-app and external notification channels are active."
        ),
    }


@router.get("", response_model=list[SafetyAlertRead])
def list_alerts(
    parent_id: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SafetyAlertRead]:
    """List safety alerts for the authorized parent."""
    target_parent_id = resolve_authorized_parent_id(current_user, parent_id, db)
    alerts = db.scalars(
        select(SafetyAlert)
        .where(SafetyAlert.parent_id == target_parent_id)
        .order_by(SafetyAlert.created_at.desc())
        .limit(limit)
    ).all()
    return [SafetyAlertRead.model_validate(a) for a in alerts]


@router.post("/sos", response_model=SafetyAlertRead, status_code=status.HTTP_201_CREATED)
def trigger_sos_alert(
    payload: SafetyAlertCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SafetyAlertRead:
    """Trigger a deterministic high-priority SOS safety alert."""
    target_parent_id = resolve_authorized_parent_id(current_user, payload.parent_id, db)
    alert = trigger_safety_alert(
        db=db,
        parent_id=target_parent_id,
        actor_user_id=current_user.id,
        severity=payload.severity,
        source="sos_button",
        message=payload.message.strip(),
    )
    db.commit()
    db.refresh(alert)
    return SafetyAlertRead.model_validate(alert)


@router.post("/{alert_id}/acknowledge", response_model=SafetyAlertRead)
def acknowledge_alert(
    alert_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SafetyAlertRead:
    """Acknowledge an open safety alert."""
    alert = db.get(SafetyAlert, alert_id)
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")
    resolve_authorized_parent_id(current_user, alert.parent_id, db)

    if alert.status == "open":
        alert.status = "acknowledged"
        alert.acknowledged_by = current_user.id
        alert.acknowledged_at = datetime.now(UTC)
        db.add(alert)
        record_activity(
            db=db,
            user_id=current_user.id,
            parent_id=alert.parent_id,
            action="safety_alert_acknowledged",
            entity_type="safety_alert",
            entity_id=alert.id,
        )
        db.commit()
        db.refresh(alert)
    return SafetyAlertRead.model_validate(alert)


@router.post("/{alert_id}/resolve", response_model=SafetyAlertRead)
def resolve_alert(
    alert_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SafetyAlertRead:
    """Resolve a safety alert."""
    alert = db.get(SafetyAlert, alert_id)
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")
    resolve_authorized_parent_id(current_user, alert.parent_id, db)

    alert.status = "resolved"
    alert.resolved_at = datetime.now(UTC)
    if not alert.acknowledged_at:
        alert.acknowledged_by = current_user.id
        alert.acknowledged_at = alert.resolved_at
    db.add(alert)
    record_activity(
        db=db,
        user_id=current_user.id,
        parent_id=alert.parent_id,
        action="safety_alert_resolved",
        entity_type="safety_alert",
        entity_id=alert.id,
    )
    db.commit()
    db.refresh(alert)
    return SafetyAlertRead.model_validate(alert)
