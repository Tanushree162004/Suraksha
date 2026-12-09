import json

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.mcp.server import mcp_server, set_mcp_session_factory
from app.models.user import User


def _extract_result(raw_result) -> dict:
    # mcp 2.x call_tool returns CallToolResult with structured_content or content blocks
    if hasattr(raw_result, "structured_content") and isinstance(
        raw_result.structured_content, dict
    ):
        return raw_result.structured_content
    if hasattr(raw_result, "content") and raw_result.content:
        return json.loads(raw_result.content[0].text)
    if isinstance(raw_result, tuple) and len(raw_result) == 2 and isinstance(raw_result[1], dict):
        return raw_result[1]
    if isinstance(raw_result, list) and raw_result:
        return json.loads(raw_result[0].text)
    if isinstance(raw_result, dict):
        return raw_result
    raise AssertionError(f"Unexpected MCP tool return shape: {type(raw_result)}")


@pytest.mark.asyncio
async def test_mcp_server_registers_8_tools_and_enforces_auth(
    client: TestClient,
    db_session: Session,
) -> None:
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=db_session.get_bind())
    set_mcp_session_factory(TestingSession)

    tools = await mcp_server.list_tools()
    tool_names = {t.name for t in tools}
    assert {
        "create_reminder",
        "list_reminders",
        "update_reminder",
        "complete_routine",
        "record_check_in",
        "create_safety_alert",
        "get_daily_summary",
        "notify_caregiver",
    }.issubset(tool_names)

    # Register two parents to test authorization isolation
    p1 = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Parent A",
            "email": "mcp.parent.a@example.com",
            "password": "StrongPassword123!",
            "role": "parent",
        },
    ).json()
    p2 = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Parent B",
            "email": "mcp.parent.b@example.com",
            "password": "StrongPassword123!",
            "role": "parent",
        },
    ).json()

    token_a = p1["access_token"]
    parent_b_id = p2["user"]["id"]

    # Invalid JWT is rejected
    bad_auth = _extract_result(
        await mcp_server.call_tool("list_reminders", {"auth_token": "not-a-valid-jwt"})
    )
    assert bad_auth["ok"] is False

    # Cross-parent access is rejected
    cross_parent = _extract_result(
        await mcp_server.call_tool(
            "list_reminders", {"auth_token": token_a, "parent_id": parent_b_id}
        )
    )
    assert cross_parent["ok"] is False

    # Create reminder -> list -> update -> complete
    created = _extract_result(
        await mcp_server.call_tool(
            "create_reminder",
            {
                "auth_token": token_a,
                "title": "Evening Walk",
                "scheduled_time": "18:00",
                "frequency": "daily",
            },
        )
    )
    assert created["ok"] is True
    routine_id = created["routine"]["id"]

    updated = _extract_result(
        await mcp_server.call_tool(
            "update_reminder",
            {
                "auth_token": token_a,
                "routine_id": routine_id,
                "scheduled_time": "18:30",
            },
        )
    )
    assert updated["ok"] is True
    assert updated["routine"]["scheduled_time"] == "18:30"

    completed = _extract_result(
        await mcp_server.call_tool(
            "complete_routine", {"auth_token": token_a, "routine_id": routine_id}
        )
    )
    assert completed["ok"] is True
    assert completed["completed_today"] is True

    # Check-in + safety alert + summary + caregiver notification (HITL)
    ci = _extract_result(
        await mcp_server.call_tool(
            "record_check_in",
            {"auth_token": token_a, "mood": "good", "energy_level": 4},
        )
    )
    assert ci["ok"] is True

    alert = _extract_result(
        await mcp_server.call_tool(
            "create_safety_alert",
            {"auth_token": token_a, "message": "Need water and help", "severity": "high"},
        )
    )
    assert alert["ok"] is True
    assert alert["alert"]["escalation_level"] >= 2

    summary = _extract_result(
        await mcp_server.call_tool("get_daily_summary", {"auth_token": token_a})
    )
    assert summary["ok"] is True
    assert summary["summary"]["routines_completed"] == 1

    notify = _extract_result(
        await mcp_server.call_tool(
            "notify_caregiver",
            {"auth_token": token_a, "message": "Please call after 7 PM"},
        )
    )
    assert notify["ok"] is True
    assert notify["status"] == "awaiting_approval"

    # Also verify FastAPI discovery endpoint /api/v1/mcp/tools
    api_tools = client.get("/api/v1/mcp/tools", headers={"Authorization": f"Bearer {token_a}"})
    assert api_tools.status_code == 200
    assert api_tools.json()["tool_count"] >= 8
    assert isinstance(db_session.get(User, p1["user"]["id"]), User)
