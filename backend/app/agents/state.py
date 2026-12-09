from typing import Any, Literal, TypedDict

from pydantic import BaseModel, Field

AgentIntent = Literal[
    "companion",
    "routine",
    "medication",
    "safety",
    "caregiver",
    "daily_summary",
]


class SupervisorDecision(BaseModel):
    """Structured output schema for supervisor intent routing."""

    intent: AgentIntent
    rationale: str = Field(max_length=240)
    requires_clarification: bool = False


class RoutineActionDecision(BaseModel):
    """Structured output for Routine Agent tool choice."""

    action: Literal["list", "create", "complete", "propose_delete"]
    title: str | None = None
    scheduled_time: str | None = None
    frequency: str = "daily"
    routine_id: str | None = None


class MedicationActionDecision(BaseModel):
    """Structured output for Medication Agent tool choice."""

    action: Literal["list", "confirm_taken", "remind", "propose_update"]
    medication_name: str | None = None
    dosage: str | None = None
    schedule_time: str | None = None


class AgentState(TypedDict):
    user_id: str
    user_role: str
    target_parent_id: str
    conversation_id: str
    language: str
    user_message: str
    history: list[dict[str, str]]
    memory_summary: str
    intent: AgentIntent
    selected_agent: str
    step_count: int
    max_steps: int
    retry_count: int
    guardrail_blocked: bool
    guardrail_reason: str | None
    steps: list[dict[str, Any]]
    cards: list[dict[str, Any]]
    approval_request: dict[str, Any] | None
    final_reply: str
    total_tokens: int
    error: str | None
