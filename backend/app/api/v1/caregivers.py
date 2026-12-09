import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_role
from app.database.session import get_db
from app.models.user import CaregiverLink, User
from app.schemas.care import CaregiverAcceptRequest, CaregiverInviteCreate, CaregiverLinkRead
from app.services.care_service import record_activity

router = APIRouter(prefix="/caregivers", tags=["Caregivers"])


def _serialize_link(link: CaregiverLink, db: Session) -> CaregiverLinkRead:
    parent = db.get(User, link.parent_id)
    caregiver = db.get(User, link.caregiver_id) if link.caregiver_id else None
    return CaregiverLinkRead(
        id=link.id,
        parent_id=link.parent_id,
        caregiver_id=link.caregiver_id,
        parent_name=parent.full_name if parent else None,
        caregiver_name=caregiver.full_name if caregiver else None,
        caregiver_email=caregiver.email if caregiver else None,
        relationship_label=link.relationship_label,
        invite_code=link.invite_code,
        status=link.status,
        can_approve_actions=link.can_approve_actions,
        created_at=link.created_at,
    )


@router.get("", response_model=list[CaregiverLinkRead])
def list_caregiver_links(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CaregiverLinkRead]:
    """List caregiver-parent links belonging to the authenticated user."""
    links = db.scalars(
        select(CaregiverLink)
        .where(
            or_(
                CaregiverLink.parent_id == current_user.id,
                CaregiverLink.caregiver_id == current_user.id,
            )
        )
        .order_by(CaregiverLink.created_at.desc())
    ).all()
    return [_serialize_link(link, db) for link in links]


@router.post("/invite", response_model=CaregiverLinkRead, status_code=status.HTTP_201_CREATED)
def create_caregiver_invite(
    payload: CaregiverInviteCreate,
    current_user: User = Depends(require_role("parent")),
    db: Session = Depends(get_db),
) -> CaregiverLinkRead:
    """Generate a single-use invite code for a trusted caregiver."""
    code = f"SURAKSHA-{secrets.token_hex(3).upper()}"
    link = CaregiverLink(
        parent_id=current_user.id,
        relationship_label=payload.relationship_label.strip(),
        invite_code=code,
        status="pending",
        can_approve_actions=payload.can_approve_actions,
    )
    db.add(link)
    db.flush()
    record_activity(
        db=db,
        user_id=current_user.id,
        parent_id=current_user.id,
        action="caregiver_invite_created",
        entity_type="caregiver_link",
        entity_id=link.id,
        details={"relationship_label": link.relationship_label},
    )
    db.commit()
    db.refresh(link)
    return _serialize_link(link, db)


@router.post("/accept", response_model=CaregiverLinkRead)
def accept_caregiver_invite(
    payload: CaregiverAcceptRequest,
    current_user: User = Depends(require_role("caregiver")),
    db: Session = Depends(get_db),
) -> CaregiverLinkRead:
    """Accept a parent's invite code as an authenticated caregiver."""
    code = payload.invite_code.strip().upper()
    link = db.scalars(select(CaregiverLink).where(CaregiverLink.invite_code == code)).first()
    if not link:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid invite code")
    if link.status != "pending" or link.caregiver_id is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This invite code has already been claimed or revoked",
        )

    link.caregiver_id = current_user.id
    link.status = "active"
    db.add(link)
    record_activity(
        db=db,
        user_id=current_user.id,
        parent_id=link.parent_id,
        action="caregiver_invite_accepted",
        entity_type="caregiver_link",
        entity_id=link.id,
        details={"caregiver_id": current_user.id},
    )
    db.commit()
    db.refresh(link)
    return _serialize_link(link, db)


@router.post("/{link_id}/revoke", response_model=CaregiverLinkRead)
def revoke_caregiver_link(
    link_id: str,
    current_user: User = Depends(require_role("parent")),
    db: Session = Depends(get_db),
) -> CaregiverLinkRead:
    """Revoke a caregiver link owned by the authenticated parent."""
    link = db.get(CaregiverLink, link_id)
    if not link or link.parent_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Caregiver link not found"
        )
    link.status = "revoked"
    db.add(link)
    db.commit()
    db.refresh(link)
    return _serialize_link(link, db)
