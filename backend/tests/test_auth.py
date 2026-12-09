from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.deps import resolve_authorized_parent_id
from app.core.security import hash_password
from app.models.user import CaregiverLink, User


def test_register_login_and_profile_update(client: TestClient) -> None:
    reg_res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Asha Sharma",
            "email": "asha@example.com",
            "password": "StrongPassword123!",
            "role": "parent",
            "preferred_language": "hi",
        },
    )
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    assert reg_data["access_token"]
    assert reg_data["user"]["role"] == "parent"
    assert reg_data["user"]["preferred_language"] == "hi"

    # Duplicate email returns 409
    dup_res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Asha Duplicate",
            "email": "ASHA@example.com",
            "password": "StrongPassword123!",
            "role": "parent",
        },
    )
    assert dup_res.status_code == 409

    # Wrong password returns 401
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "asha@example.com", "password": "wrong"},
    )
    assert bad_login.status_code == 401

    # Valid login + /auth/me + /users/me update
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "asha@example.com", "password": "StrongPassword123!"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    me_res = client.get("/api/v1/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "asha@example.com"

    patch_res = client.patch(
        "/api/v1/users/me",
        headers=headers,
        json={"emergency_contact_name": "Rohan Sharma", "emergency_contact_phone": "+919800000000"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["emergency_contact_name"] == "Rohan Sharma"


def test_unauthenticated_access_rejected(client: TestClient) -> None:
    res = client.get("/api/v1/auth/me")
    assert res.status_code == 401


def test_resolve_authorized_parent_id_enforces_caregiver_link(db_session: Session) -> None:
    parent = User(
        full_name="Parent One",
        email="parent1@example.com",
        hashed_password=hash_password("Pass1234!"),
        role="parent",
    )
    other_parent = User(
        full_name="Parent Two",
        email="parent2@example.com",
        hashed_password=hash_password("Pass1234!"),
        role="parent",
    )
    caregiver = User(
        full_name="Caregiver One",
        email="caregiver1@example.com",
        hashed_password=hash_password("Pass1234!"),
        role="caregiver",
    )
    db_session.add_all([parent, other_parent, caregiver])
    db_session.commit()

    # Parent cannot access another parent's ID
    try:
        resolve_authorized_parent_id(parent, other_parent.id, db_session)
        raise AssertionError("Expected HTTPException 403")
    except HTTPException as exc:
        assert exc.status_code == 403

    # Unlinked caregiver is rejected
    try:
        resolve_authorized_parent_id(caregiver, parent.id, db_session)
        raise AssertionError("Expected HTTPException 403")
    except HTTPException as exc:
        assert exc.status_code == 403

    # Active link grants access only to linked parent
    link = CaregiverLink(
        parent_id=parent.id,
        caregiver_id=caregiver.id,
        invite_code="SURAKSHA-TEST1",
        status="active",
    )
    db_session.add(link)
    db_session.commit()

    assert resolve_authorized_parent_id(caregiver, parent.id, db_session) == parent.id
