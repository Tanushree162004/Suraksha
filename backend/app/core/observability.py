import logging
from typing import Any

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.agent import AgentTrace

logger = logging.getLogger(__name__)


def _emit_langfuse_trace(
    user_id: str,
    conversation_id: str | None,
    agent_name: str,
    intent: str,
    steps: list[dict[str, Any]],
    total_tokens: int,
    latency_ms: int,
    status: str,
    error_message: str | None,
) -> None:
    """Send trace telemetry to Langfuse when configured; fail safely if disabled."""
    settings = get_settings()
    if (
        not settings.LANGFUSE_ENABLED
        or not settings.LANGFUSE_PUBLIC_KEY
        or not settings.LANGFUSE_SECRET_KEY
        or settings.LANGFUSE_PUBLIC_KEY.startswith("pk-lf-your")
    ):
        return

    try:
        from langfuse import Langfuse

        client = Langfuse(
            public_key=settings.LANGFUSE_PUBLIC_KEY,
            secret_key=settings.LANGFUSE_SECRET_KEY,
            host=settings.LANGFUSE_HOST,
        )
        trace = client.trace(
            name="suraksha-agent-run",
            user_id=user_id,
            session_id=conversation_id,
            metadata={
                "agent_name": agent_name,
                "intent": intent,
                "latency_ms": latency_ms,
                "total_tokens": total_tokens,
                "status": status,
                "error_message": error_message,
            },
        )
        for step in steps:
            trace.span(
                name=f"{step.get('agent', 'agent')}:{step.get('action', 'step')}",
                metadata=step,
            )
        client.flush()
    except Exception as exc:  # pragma: no cover - telemetry must never crash user requests
        logger.warning("Langfuse trace emission skipped due to error: %s", exc)


def record_agent_trace(
    db: Session,
    user_id: str,
    conversation_id: str | None,
    agent_name: str,
    intent: str,
    steps: list[dict[str, Any]],
    total_tokens: int,
    latency_ms: int,
    status: str = "completed",
    error_message: str | None = None,
) -> AgentTrace:
    """Persist an execution trace to PostgreSQL and forward to Langfuse if enabled."""
    trace = AgentTrace(
        conversation_id=conversation_id,
        user_id=user_id,
        agent_name=agent_name,
        intent=intent,
        steps_json=steps,
        total_tokens=total_tokens,
        latency_ms=latency_ms,
        status=status,
        error_message=error_message,
    )
    db.add(trace)
    _emit_langfuse_trace(
        user_id=user_id,
        conversation_id=conversation_id,
        agent_name=agent_name,
        intent=intent,
        steps=steps,
        total_tokens=total_tokens,
        latency_ms=latency_ms,
        status=status,
        error_message=error_message,
    )
    return trace
