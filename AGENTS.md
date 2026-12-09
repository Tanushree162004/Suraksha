# AGENTS.md — Suraksha Engineering & Safety Guidelines

## Project Identity
- **Suraksha** is a full-stack agentic AI companion for ageing parents and their authorized caregivers.
- Stack: React + Vite + TypeScript + Tailwind + shadcn/ui (`frontend/`), Python + FastAPI + SQLAlchemy + Alembic + LangGraph + Official Python MCP SDK + Langfuse (`backend/`), Neon PostgreSQL, Render.

## Non-Negotiable Safety & Security Rules
1. **No clinical or emergency guarantees**: Never claim clinically validated fall detection, medical diagnosis, or guaranteed emergency monitoring.
2. **Deterministic safety escalation**: Never rely solely on an LLM to trigger SOS alerts or caregiver escalation; backend services deterministically record alerts, audit activity, and trigger escalation rules.
3. **Medication accuracy**: Always distinguish a scheduled medication *reminder* from a user-*confirmed* medication *completion* (`medication_logs`).
4. **Human-in-the-Loop (HITL)**: Consequential agent actions (e.g., editing medication schedules, deleting routines, sending caregiver escalations from chat) require explicit user approval (`approvals`).
5. **Authorization**: Never trust client-supplied `user_id` or `parent_id`; derive identity from validated JWTs and verify `caregiver_links` ownership in both REST endpoints and MCP tools.
6. **Secrets**: Never commit `.env`, API keys, or database passwords. Keep `.env.example` placeholder-only.
