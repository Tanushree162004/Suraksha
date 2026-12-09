from fastapi.testclient import TestClient


def test_notification_channels_and_sos_escalation_progression(client: TestClient) -> None:
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Safety Parent",
            "email": "safety.channels@example.com",
            "password": "StrongPassword123!",
            "role": "parent",
        },
    )
    assert reg.status_code == 201
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    ch = client.get("/api/v1/alerts/channels", headers=headers)
    assert ch.status_code == 200
    assert ch.json()["in_app"] is True
    assert ch.json()["sms_configured"] is False
    assert ch.json()["smtp_configured"] is False

    # First medium alert -> escalation level 1; second open alert -> bumps to level 2
    a1 = client.post(
        "/api/v1/alerts/sos",
        headers=headers,
        json={"message": "First alert", "severity": "medium"},
    )
    assert a1.status_code == 201
    assert a1.json()["escalation_level"] == 1

    a2 = client.post(
        "/api/v1/alerts/sos",
        headers=headers,
        json={"message": "Follow-up alert", "severity": "medium"},
    )
    assert a2.status_code == 201
    assert a2.json()["escalation_level"] == 2
