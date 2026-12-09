import asyncio
import json
from collections.abc import AsyncGenerator
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.workflows.suraksha_graph import run_agent_turn
from app.api.deps import get_current_user, resolve_authorized_parent_id
from app.database.session import get_db
from app.models.agent import AgentTrace, Conversation, Message
from app.models.user import User

router = APIRouter(prefix="/agent", tags=["AI Companion Agent"])


class AgentChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    conversation_id: str | None = None
    parent_id: str | None = None
    language: str = "en"


class AgentChatResponse(BaseModel):
    conversation_id: str
    reply: str
    intent: str
    selected_agent: str
    steps: list[dict[str, Any]]
    cards: list[dict[str, Any]]
    approval: dict[str, Any] | None = None
    latency_ms: int
    total_tokens: int


@router.get("/conversations")
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """List persistent AI conversations for the authenticated user."""
    rows = db.scalars(
        select(Conversation)
        .where(Conversation.user_id == current_user.id)
        .order_by(Conversation.updated_at.desc())
        .limit(20)
    ).all()
    return [
        {
            "id": c.id,
            "title": c.title,
            "updated_at": c.updated_at.isoformat(),
        }
        for c in rows
    ]


@router.get("/conversations/{conversation_id}/messages")
def list_conversation_messages(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """Return persisted messages for a conversation owned by the current user."""
    conv = db.get(Conversation, conversation_id)
    if not conv or conv.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    msgs = db.scalars(
        select(Message).where(Message.conversation_id == conv.id).order_by(Message.created_at.asc())
    ).all()
    return [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "created_at": m.created_at.isoformat(),
            "steps": (m.metadata_json or {}).get("steps", []),
            "cards": (m.metadata_json or {}).get("cards", []),
        }
        for m in msgs
    ]


@router.get("/traces")
def list_recent_traces(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """Return recent observability traces for the authenticated user."""
    traces = db.scalars(
        select(AgentTrace)
        .where(AgentTrace.user_id == current_user.id)
        .order_by(AgentTrace.created_at.desc())
        .limit(20)
    ).all()
    return [
        {
            "id": t.id,
            "conversation_id": t.conversation_id,
            "agent_name": t.agent_name,
            "intent": t.intent,
            "total_tokens": t.total_tokens,
            "latency_ms": t.latency_ms,
            "status": t.status,
            "steps": t.steps_json,
            "created_at": t.created_at.isoformat(),
        }
        for t in traces
    ]


@router.post("/chat", response_model=AgentChatResponse)
def agent_chat(
    payload: AgentChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AgentChatResponse:
    """Execute one LangGraph multi-agent turn and return structured result."""
    target_parent_id = resolve_authorized_parent_id(current_user, payload.parent_id, db)
    result = run_agent_turn(
        db=db,
        user_id=current_user.id,
        user_role=current_user.role,
        target_parent_id=target_parent_id,
        user_message=payload.message,
        conversation_id=payload.conversation_id,
        language=payload.language or current_user.preferred_language,
    )
    return AgentChatResponse(**result)


@router.post("/chat/stream")
async def agent_chat_stream(
    payload: AgentChatRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    """Stream agent execution steps, Generative UI cards, HITL approvals, and tokens via SSE."""
    target_parent_id = resolve_authorized_parent_id(current_user, payload.parent_id, db)
    result = run_agent_turn(
        db=db,
        user_id=current_user.id,
        user_role=current_user.role,
        target_parent_id=target_parent_id,
        user_message=payload.message,
        conversation_id=payload.conversation_id,
        language=payload.language or current_user.preferred_language,
    )

    async def event_generator() -> AsyncGenerator[str, None]:
        conv_id = result["conversation_id"]
        for step in result["steps"]:
            if await request.is_disconnected():
                return
            step_evt = json.dumps({"type": "step", "conversation_id": conv_id, "step": step})
            yield f"data: {step_evt}\n\n"
            await asyncio.sleep(0.03)

        for card in result["cards"]:
            if await request.is_disconnected():
                return
            card_evt = json.dumps({"type": "card", "conversation_id": conv_id, "card": card})
            yield f"data: {card_evt}\n\n"

        if result.get("approval"):
            if await request.is_disconnected():
                return
            yield (
                "data: "
                + json.dumps(
                    {
                        "type": "approval",
                        "conversation_id": conv_id,
                        "approval": result["approval"],
                    }
                )
                + "\n\n"
            )

        words = result["reply"].split(" ")
        for idx, word in enumerate(words):
            if await request.is_disconnected():
                return
            chunk = word if idx == len(words) - 1 else f"{word} "
            tok_evt = json.dumps({"type": "token", "conversation_id": conv_id, "token": chunk})
            yield f"data: {tok_evt}\n\n"
            await asyncio.sleep(0.015)

        yield f"data: {json.dumps({'type': 'done', 'conversation_id': conv_id})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
