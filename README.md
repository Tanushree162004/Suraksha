# Suraksha — Agentic AI Companion for Ageing Parents

**Suraksha** (*"Protection / Care"*) is a full-stack agentic AI companion designed to help ageing parents manage daily routines, medication schedules, wellness check-ins, caregiver communication, and safety alerts—while giving authorized caregivers calm visibility, timely alerts, and human-in-the-loop oversight.

> Built for the **Nebula9.ai Full Stack GenAI Intern Build Assignment (Dec 2026)**.

---

## Problem Statement

Ageing parents living independently or semi-independently often struggle with fragmented reminder apps, complex medical dashboards, and delayed caregiver communication during moments of distress. Meanwhile, caregivers want non-intrusive visibility into daily wellness without constantly interrupting their parents.

**Suraksha solves this** by combining an accessible, bilingual (English & Hindi) AI companion powered by a **LangGraph multi-agent workflow** and a **standalone Python MCP server** with **deterministic backend safety escalation** and persistent PostgreSQL state.

---

## Core Features (Planned & In Progress)

- **Role-Based Authentication & Linking**: Secure JWT authentication (`Parent` and `Caregiver` roles) with invite-code caregiver-parent linking and resource-level authorization.
- **Accessible Parent & Caregiver Dashboards**: High-contrast, large-target UI for older adults; structured activity, alert, and medication adherence overview for caregivers.
- **LangGraph Multi-Agent Companion**:
  - Supervisor routing across 6 specialized agents: **Companion**, **Routine**, **Medication**, **Safety**, **Caregiver**, and **Daily Summary**.
  - Streaming SSE responses with mid-stream **Stop Generation**, live **Agent Transparency** step logs, **Generative UI** cards, and **Human-in-the-Loop (HITL)** approval dialogs.
- **Standalone MCP Server**: Built with the official Python MCP SDK (`mcp`), exposing validated, authorization-checked tools (`create_reminder`, `list_reminders`, `update_reminder`, `complete_routine`, `record_check_in`, `create_safety_alert`, `get_daily_summary`, `notify_caregiver`).
- **Voice Assistant (EN / HI)**: Browser Web Speech API voice input and speech synthesis with microphone permission handling and text fallback.
- **Deterministic Safety & Medication Integrity**: SOS alerts escalate via deterministic backend rules; medication reminders are strictly separated from user-confirmed completion logs.
- **Observability & Guardrails**: Prompt-injection screening, Pydantic structured output validation, step limits (`AGENT_MAX_STEPS`), and Langfuse + PostgreSQL `agent_traces` logging.

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui patterns, React Router, TanStack Query, Framer Motion, Recharts, Lucide React
- **Backend**: Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, PyJWT, bcrypt
- **Agentic AI & MCP**: LangGraph, LangChain, OpenAI API, Official Python MCP SDK (`mcp`), Langfuse
- **Database & Hosting**: Neon PostgreSQL, Render (Static Site + Web Service)

---

## Repository Structure

```text
Suraksha/
├── frontend/          # React + TypeScript + Vite web application
├── backend/           # FastAPI + LangGraph + Alembic + standalone MCP server
├── docs/              # Architecture, DB schema, agent workflow, API & deployment docs
├── .env.example       # Safe placeholder environment variables
├── render.yaml        # Render deployment blueprint
└── README.md
```

---

## Local Setup (Preview — Full Instructions Updated Per Milestone)

1. **Copy environment templates**:
   - Copy `backend/.env.example` to `backend/.env` and set your Neon `DATABASE_URL`, `JWT_SECRET_KEY`, and `OPENAI_API_KEY`.
   - Copy `frontend/.env.example` to `frontend/.env`.
2. **Backend**:
   ```bash
   cd backend
   python -m venv .venv
   # Windows PowerShell: .venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn app.main:app --reload
   ```
3. **Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## Technical Decisions, Alternatives & AI Tool Usage

*(Detailed trade-offs, known limitations, live deployment links, screenshots, and documented examples of AI-generated code modified/fixed during development will be finalized as implementation milestones complete.)*
