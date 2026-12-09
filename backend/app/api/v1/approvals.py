from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, resolve_authorized_parent_id
from app.database.session import get_db
from app.models.safety import ApprovalRequest
from app.models.user import User
from app.schemas.care import ApprovalRead
from app.services.care_service import execute_approved_action, record_activity

router = APIRouter(prefix="/approvals", tags=["Human-in-the-Loop Approvals"])


@router.get("", response_model=list[ApprovalRead])
def list_approvals(
    parent_id: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ApprovalRead]:
    """List HITL approval requests for the authorized parent."""
    target_parent_id = resolve_authorized_parent_id(current_user, parent_id, db)
    rows = db.scalars(
        select(ApprovalRequest)
        .where(ApprovalRequest.parent_id == target_parent_id)
        .order_by(ApprovalRequest.created_at.desc())
    ).all()
    return [ApprovalRead.model_validate(row) for row in rows]


@router.post("/{approval_id}/approve", response_model=ApprovalRead)
def approve_request(
    approval_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApprovalRead:
    """Approve a pending HITL action and execute it deterministically."""
    approval = db.get(ApprovalRequest, approval_id)
    if not approval:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Approval request not found"
        )
    resolve_authorized_parent_id(current_user, approval.parent_id, db)

    if approval.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Approval request is already '{approval.status}'",
        )

    approval.status = "approved"
    approval.decided_by = current_user.id
    approval.decided_at = datetime.now(UTC)
    db.add(approval)
    execute_approved_action(db=db, approval=approval, decider_id=current_user.id)
    db.commit()
    db.refresh(approval)
    return ApprovalRead.model_validate(approval)


@router.post("/{approval_id}/reject", response_model=ApprovalRead)
def reject_request(
    approval_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApprovalRead:
    """Reject a pending HITL action."""
    approval = db.get(ApprovalRequest, approval_id)
    if not approval:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Approval request not found"
        )
    resolve_authorized_parent_id(current_user, approval.parent_id, db)

    if approval.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Approval request is already '{approval.status}'",
        )

    approval.status = "rejected"
    approval.decided_by = current_user.id
    approval.decided_at = datetime.now(UTC)
    db.add(approval)
    record_activity(
        db=db,
        user_id=current_user.id,
        parent_id=approval.parent_id,
        action=f"rejected_{approval.action_type}",
        entity_type="approval",
        entity_id=approval.id,
    )
    db.commit()
    db.refresh(approval)
    return ApprovalRead.model_validate(approval)
