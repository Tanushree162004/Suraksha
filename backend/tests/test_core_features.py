from fastapi.testclient import TestClient


def _register_and_headers(client: TestClient, email: str, role: str, name: str) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": name,
            "email": email,
            "password": "StrongPassword123!",
            "role": role,
        },
    )
    assert res.status_code == 201
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_caregiver_linking_and_core_care_workflows(client: TestClient) -> None:
    parent_headers = _register_and_headers(
        client, "parent.core@example.com", "parent", "Meera Devi"
    )
    caregiver_headers = _register_and_headers(
        client, "caregiver.core@example.com", "caregiver", "Vikram"
    )

    # Caregiver cannot read parent summary before linking
    unlinked = client.get("/api/v1/summaries/today", headers=caregiver_headers)
    assert unlinked.status_code == 403

    # Parent generates invite -> Caregiver accepts
    inv_res = client.post(
        "/api/v1/caregivers/invite",
        headers=parent_headers,
        json={"relationship_label": "Son"},
    )
    assert inv_res.status_code == 201
    invite_code = inv_res.json()["invite_code"]

    acc_res = client.post(
        "/api/v1/caregivers/accept",
        headers=caregiver_headers,
        json={"invite_code": invite_code},
    )
    assert acc_res.status_code == 200
    assert acc_res.json()["status"] == "active"

    # Routine lifecycle
    r_res = client.post(
        "/api/v1/routines",
        headers=parent_headers,
        json={"title": "Morning Walk", "scheduled_time": "07:30", "frequency": "daily"},
    )
    assert r_res.status_code == 201
    routine_id = r_res.json()["id"]
    assert r_res.json()["completed_today"] is False

    comp_res = client.post(f"/api/v1/routines/{routine_id}/complete", headers=parent_headers)
    assert comp_res.status_code == 200
    assert comp_res.json()["completed_today"] is True

    # Medication reminder vs. confirmation distinction
    m_res = client.post(
        "/api/v1/medications",
        headers=parent_headers,
        json={"name": "Vitamin D3", "dosage": "1 tablet", "schedule_time": "09:00"},
    )
    assert m_res.status_code == 201
    med_id = m_res.json()["id"]

    rem_res = client.post(f"/api/v1/medications/{med_id}/remind", headers=parent_headers)
    assert rem_res.status_code == 200
    assert rem_res.json()["status"] == "reminded"

    # Still NOT confirmed after reminder alone
    meds_after_remind = client.get("/api/v1/medications", headers=parent_headers).json()
    assert meds_after_remind[0]["reminder_sent_today"] is True
    assert meds_after_remind[0]["confirmed_today"] is False

    # Now user explicitly confirms
    conf_res = client.post(
        f"/api/v1/medications/{med_id}/confirm",
        headers=parent_headers,
        json={"status": "confirmed_taken"},
    )
    assert conf_res.status_code == 200
    assert conf_res.json()["status"] == "confirmed_taken"

    meds_after_confirm = client.get("/api/v1/medications", headers=parent_headers).json()
    assert meds_after_confirm[0]["confirmed_today"] is True

    # Check-in with 'unwell' deterministically creates a safety alert
    ci_res = client.post(
        "/api/v1/check-ins",
        headers=parent_headers,
        json={"mood": "unwell", "energy_level": 2, "notes": "Feeling dizzy"},
    )
    assert ci_res.status_code == 201

    # Caregiver sees alert and triggers SOS escalation
    sos_res = client.post(
        "/api/v1/alerts/sos",
        headers=parent_headers,
        json={"message": "Need help right now", "severity": "critical"},
    )
    assert sos_res.status_code == 201
    assert sos_res.json()["escalation_level"] == 3
    assert "external_unconfigured" in sos_res.json()["notification_status"]
    alert_id = sos_res.json()["id"]

    ack_res = client.post(f"/api/v1/alerts/{alert_id}/acknowledge", headers=caregiver_headers)
    assert ack_res.status_code == 200
    assert ack_res.json()["status"] == "acknowledged"

    # Daily summary reflects completed routine, confirmed med, check-in, and open alert
    summary = client.get("/api/v1/summaries/today", headers=caregiver_headers).json()
    assert summary["routines_completed"] == 1
    assert summary["medications_confirmed"] == 1
    assert summary["open_alerts_count"] >= 1


def test_demo_login_creates_linked_synthetic_accounts(client: TestClient) -> None:
    p_res = client.post("/api/v1/auth/demo-login", json={"role": "parent"})
    assert p_res.status_code == 200
    assert p_res.json()["user"]["role"] == "parent"

    c_res = client.post("/api/v1/auth/demo-login", json={"role": "caregiver"})
    assert c_res.status_code == 200
    assert c_res.json()["user"]["role"] == "caregiver"

    c_headers = {"Authorization": f"Bearer {c_res.json()['access_token']}"}
    summary_res = client.get("/api/v1/summaries/today", headers=c_headers)
    assert summary_res.status_code == 200
    assert summary_res.json()["routines_total"] >= 2
