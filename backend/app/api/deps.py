from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import InvalidTokenError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.database.session import get_db
from app.models.user import CaregiverLink, User

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Validate Bearer JWT and load the authenticated active user."""
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = decode_access_token(credentials.credentials)
        user_id = payload.get("sub")
        if not user_id:
            raise ValueError("Missing subject claim")
    except (InvalidTokenError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account not found or inactive",
        )
    return user


def require_role(*allowed_roles: str):
    """Enforce role-based access control on a route."""

    def _dependency(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient role permissions for this action",
            )
        return current_user

    return _dependency


def resolve_authorized_parent_id(
    current_user: User,
    requested_parent_id: str | None,
    db: Session,
) -> str:
    """
    Never trust arbitrary parent_id/user_id from the client.
    - Parents always resolve to their own user ID (and cannot request another parent's ID).
    - Caregivers must have an active CaregiverLink for the target parent.
    """
    if current_user.role == "parent":
        if requested_parent_id and requested_parent_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Parents cannot access another parent's records",
            )
        return current_user.id

    if current_user.role == "caregiver":
        stmt = select(CaregiverLink).where(
            CaregiverLink.caregiver_id == current_user.id,
            CaregiverLink.status == "active",
        )
        if requested_parent_id:
            stmt = stmt.where(CaregiverLink.parent_id == requested_parent_id)
        link = db.scalars(stmt).first()
        if not link:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No active caregiver link found for this parent",
            )
        return link.parent_id

    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized role")
