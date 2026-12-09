# Agent Workflow — Suraksha

## LangGraph Supervisor & 6 Specialized Agents

Suraksha implements a stateful `StateGraph` (`backend/app/agents/workflows/suraksha_graph.py`) with bounded steps (`AGENT_MAX_STEPS=8`), bounded LLM retries (`AGENT_MAX_RETRIES=2`), and deterministic safety overrides.

```mermaid
flowchart TD
    U["User Message + Persistent History"] --> G["Guardrail Node<br/>Prompt-Injection & Step-Budget Check"]
    G -->|Blocked| END1["Safe Blocked Reply"]
    G -->|Allowed| S["Supervisor Node<br/>Deterministic SOS Check + Structured Intent Routing"]
    S --> C["Companion Agent"]
    S --> R["Routine Agent<br/>HITL on Delete"]
    S --> M["Medication Agent<br/>Confirmed vs Reminded + HITL on Edit"]
    S --> SF["Safety Agent<br/>Deterministic SOS Escalation"]
    S --> CG["Caregiver Agent<br/>HITL on Chat Escalation"]
    S --> DS["Daily Summary Agent"]
    C & R & M & SF & CG & DS --> P["Persist Messages, Memory Summary, PostgreSQL Trace & Langfuse"]
```

## Safety & Human-in-the-Loop (HITL) Guarantees
- **Emergency routing**: Urgent SOS/emergency phrases bypass LLM uncertainty and route directly to `safety_agent` -> `trigger_safety_alert`.
- **HITL approvals**: Deleting a routine, changing a medication schedule, or triggering a non-SOS caregiver notification from chat creates a `pending` `ApprovalRequest` card in the UI instead of mutating silently.
- **Medication accuracy**: `confirm_medication` only records `confirmed_taken` on explicit user confirmation, keeping scheduled reminders separate.
