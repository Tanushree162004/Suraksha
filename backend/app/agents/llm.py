import logging
from typing import TypeVar

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_openai import ChatOpenAI
from pydantic import BaseModel

from app.core.config import get_settings

logger = logging.getLogger(__name__)
T = TypeVar("T", bound=BaseModel)


def has_live_openai_key() -> bool:
    key = get_settings().OPENAI_API_KEY.strip()
    return bool(key) and not key.startswith("sk-your-") and len(key) > 15


def get_chat_model(temperature: float = 0.2) -> ChatOpenAI | None:
    if not has_live_openai_key():
        return None
    settings = get_settings()
    return ChatOpenAI(
        model=settings.OPENAI_MODEL,
        api_key=settings.OPENAI_API_KEY,
        temperature=temperature,
        timeout=25,
        max_retries=1,
    )


def invoke_structured_with_retries(
    schema: type[T],
    system_prompt: str,
    user_prompt: str,
) -> tuple[T | None, int, str | None]:
    """Call OpenAI with Pydantic structured output and bounded retries."""
    model = get_chat_model(temperature=0.0)
    if not model:
        return None, 0, None

    max_retries = get_settings().AGENT_MAX_RETRIES
    last_error: str | None = None
    structured_llm = model.with_structured_output(schema)

    for _ in range(max_retries + 1):
        try:
            result = structured_llm.invoke(
                [
                    SystemMessage(content=system_prompt),
                    HumanMessage(content=user_prompt),
                ]
            )
            return result, 120, None
        except Exception as exc:
            last_error = str(exc)
            logger.warning("Structured LLM call failed, retrying: %s", exc)

    return None, 0, last_error


def invoke_text_with_retries(
    system_prompt: str,
    user_prompt: str,
    history: list[dict[str, str]] | None = None,
) -> tuple[str | None, int, str | None]:
    """Call OpenAI for natural-language response with bounded retries."""
    model = get_chat_model(temperature=0.35)
    if not model:
        return None, 0, None

    messages: list[SystemMessage | HumanMessage] = [SystemMessage(content=system_prompt)]
    if history:
        recent = history[-6:]
        history_block = "\n".join(f"{m['role']}: {m['content']}" for m in recent)
        messages.append(SystemMessage(content=f"Recent conversation context:\n{history_block}"))
    messages.append(HumanMessage(content=user_prompt))

    max_retries = get_settings().AGENT_MAX_RETRIES
    last_error: str | None = None
    for _ in range(max_retries + 1):
        try:
            response = model.invoke(messages)
            usage = getattr(response, "usage_metadata", None) or {}
            tokens = int(usage.get("total_tokens", 180))
            return str(response.content), tokens, None
        except Exception as exc:
            last_error = str(exc)
            logger.warning("Text LLM call failed, retrying: %s", exc)

    return None, 0, last_error
