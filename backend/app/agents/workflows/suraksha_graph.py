import time
from typing import Any

from langgraph.graph import END, StateGraph
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.nodes.specialists import (
    caregiver_agent_node,
    companion_agent_node,
    daily_summary_agent_node,
    guardrail_node,
    medication_agent_node,
    routine_agent_node,
    safety_agent_node,
    supervisor_node,
)
from app.agents.state import AgentState
from app.core.config import get_settings
from app.core.observability import record_agent_trace
from app.models.agent import Conversation, Message


def _route_after_guardrail(state: AgentState) -> str:
    if state["guardrail_blocked"]:
        return "end"
    return "supervisor"


def _route_after_supervisor(state: AgentState) -> str:
    if state["step_count"] >= state["max_steps"]:
        return "end"
    return state["selected_agent"]


def build_suraksha_graph(db: Session):
    """Build and compile the Suraksha LangGraph multi-agent workflow."""
    graph = StateGraph(AgentState)

    graph.add_node("guardrail", guardrail_node)
    graph.add_node("supervisor", supervisor_node)
    graph.add_node("companion_agent", lambda s: companion_agent_node(s, db))
    graph.add_node("routine_agent", lambda s: routine_agent_node(s, db))
    graph.add_node("medication_agent", lambda s: medication_agent_node(s, db))
    graph.add_node("safety_agent", lambda s: safety_agent_node(s, db))
    graph.add_node("caregiver_agent", lambda s: caregiver_agent_node(s, db))
    graph.add_node("daily_summary_agent", lambda s: daily_summary_agent_node(s, db))

    graph.set_entry_point("guardrail")
    graph.add_conditional_edges(
        "guardrail",
        _route_after_guardrail,
        {"supervisor": "supervisor", "end": END},
    )
    graph.add_conditional_edges(
        "supervisor",
        _route_after_supervisor,
        {
            "companion_agent": "companion_agent",
            "routine_agent": "routine_agent",
            "medication_agent": "medication_agent",
            "safety_agent": "safety_agent",
            "caregiver_agent": "caregiver_agent",
            "daily_summary_agent": "daily_summary_agent",
            "end": END,
        },
    )

    for node_name in (
        "companion_agent",
        "routine_agent",
        "medication_agent",
        "safety_agent",
        "caregiver_agent",
        "daily_summary_agent",
    ):
        graph.add_edge(node_name, END)

    return graph.compile()


def run_agent_turn(
    db: Session,
    user_id: str,
    user_role: str,
    target_parent_id: str,
    user_message: str,
    conversation_id: str | None = None,
    language: str = "en",
) -> dict[str, Any]:
    """Execute a full persistent LangGraph turn with tracing and conversation memory."""
    settings = get_settings()
    started = time.perf_counter()

    conversation: Conversation | None = None
    if conversation_id:
        conversation = db.get(Conversation, conversation_id)
        if conversation and conversation.user_id != user_id:
            conversation = None

    if not conversation:
        conversation = Conversation(
            user_id=user_id,
            title=user_message.strip()[:60] or "Suraksha Companion",
            memory_summary="",
        )
        db.add(conversation)
        db.flush()

    past_messages = db.scalars(
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.created_at.asc())
        .limit(12)
    ).all()
    history = [{"role": m.role, "content": m.content} for m in past_messages]

    user_row = Message(
        conversation_id=conversation.id,
        role="user",
        content=user_message,
        metadata_json={"language": language},
    )
    db.add(user_row)
    db.flush()

    initial_state: AgentState = {
        "user_id": user_id,
        "user_role": user_role,
        "target_parent_id": target_parent_id,
        "conversation_id": conversation.id,
        "language": language,
        "user_message": user_message,
        "history": history,
        "memory_summary": conversation.memory_summary or "",
        "intent": "companion",
        "selected_agent": "companion_agent",
        "step_count": 0,
        "max_steps": settings.AGENT_MAX_STEPS,
        "retry_count": 0,
        "guardrail_blocked": False,
        "guardrail_reason": None,
        "steps": [],
        "cards": [],
        "approval_request": None,
        "final_reply": "",
        "total_tokens": 0,
        "error": None,
    }

    compiled = build_suraksha_graph(db)
    final_state = compiled.invoke(
        initial_state,
        config={"recursion_limit": settings.AGENT_MAX_STEPS + 4},
    )

    latency_ms = int((time.perf_counter() - started) * 1000)

    assistant_row = Message(
        conversation_id=conversation.id,
        role="assistant",
        content=final_state["final_reply"],
        metadata_json={
            "intent": final_state["intent"],
            "agent": final_state["selected_agent"],
            "steps": final_state["steps"],
            "cards": final_state["cards"],
        },
    )
    db.add(assistant_row)

    # Lightweight cross-session memory update
    conversation.memory_summary = (
        f"Last intent: {final_state['intent']}. Last topic: {user_message[:120]}"
    )
    db.add(conversation)

    record_agent_trace(
        db=db,
        user_id=user_id,
        conversation_id=conversation.id,
        agent_name=final_state["selected_agent"],
        intent=final_state["intent"],
        steps=final_state["steps"],
        total_tokens=final_state["total_tokens"],
        latency_ms=latency_ms,
        status="blocked" if final_state["guardrail_blocked"] else "completed",
        error_message=final_state.get("error"),
    )

    db.commit()

    return {
        "conversation_id": conversation.id,
        "reply": final_state["final_reply"],
        "intent": final_state["intent"],
        "selected_agent": final_state["selected_agent"],
        "steps": final_state["steps"],
        "cards": final_state["cards"],
        "approval": final_state["approval_request"],
        "latency_ms": latency_ms,
        "total_tokens": final_state["total_tokens"],
    }
