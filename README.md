# Suraksha — Agentic AI Companion for Ageing Parents

**Suraksha** (*"Protection / Care"*) is a full-stack agentic AI companion designed to help ageing parents manage daily routines, confirmed medications, wellness check-ins, caregiver communication, and safety alerts—while giving authorized family caregivers calm visibility, Human-in-the-Loop oversight, and deterministic safety escalation.

> Built for the **Nebula9.ai Full Stack GenAI Intern Build Assignment (Dec 2026)**.

---

## Problem Statement

Ageing parents living independently often struggle with fragmented reminder apps, complex interfaces, and delayed caregiver communication during moments of distress. A basic single-prompt chatbot cannot safely manage these workflows because casual conversation, medication confirmation, schedule modifications, and emergency escalations carry very different safety and authorization requirements.

**Suraksha solves this** using a **LangGraph Supervisor + 6 specialized agents**, a **standalone Python MCP server**, **SSE streaming with mid-stream stop & live agent transparency**, **Human-in-the-Loop (HITL) approval gates**, and **deterministic backend safety escalation** backed by **Neon PostgreSQL**.

---

## Core Features

- **Role-Based JWT Auth & Caregiver Linking**: Separate `Parent` and `Caregiver` experiences with bcrypt password hashing, JWT authentication, invite-code linking (`caregiver_links`), and server-side ownership checks (`resolve_authorized_parent_id`).
- **Accessible Elder-Friendly UI (14 Screens)**: Warm healthcare-inspired palette, Large Text Mode (`A+`), bilingual English & Hindi support, loading skeletons, empty states, and retryable errors.
- **LangGraph Multi-Agent Companion**:
  - **Guardrail Node**: Prompt-injection screening, length limits, and explicit step limit (`AGENT_MAX_STEPS=8`).
  - **Supervisor Node**: Pydantic structured routing (`SupervisorDecision`) across 6 specialized agents—**Companion**, **Routine**, **Medication**, **Safety**, **Caregiver**, and **Daily Summary**—with deterministic SOS keyword bypass so emergencies never depend solely on an LLM.
  - **Streaming & Transparency**: Real-time SSE streaming (`/api/v1/agent/chat/stream`) with **Stop Generation** (`AbortController`), live **Agent Execution Trace**, **Generative UI** cards, persistent conversation threads, and **HITL Approval Cards**.
- **Standalone Python MCP Server (`backend/app/mcp/server.py`)**: Built with the official Python MCP SDK (`mcp 2.x` `MCPServer`), exposing 8 JWT-authorized, Pydantic-validated tools (`create_reminder`, `list_reminders`, `update_reminder`, `complete_routine`, `record_check_in`, `create_safety_alert`, `get_daily_summary`, `notify_caregiver`).
- **Bilingual Voice Assistant**: Browser Web Speech API voice input & speech synthesis (`en-IN` / `hi-IN`) with quick-phrase chips, replay/stop audio controls, and full text-input fallback.
- **Safety & Medication Integrity**:
  - Strictly distinguishes scheduled medication *reminders* (`reminded`) from explicit user-*confirmed* intake (`confirmed_taken`).
  - Deterministic backend escalation levels (`1`–`3`) and honest reporting when external SMS/SMTP channels are not configured.
- **Observability**: Execution latency, token counts, and step traces persisted to PostgreSQL (`agent_traces`) and forwarded to **Langfuse** when enabled.

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Radix UI primitives, React Router, TanStack Query, Framer Motion, Recharts, Lucide React, Vitest
- **Backend**: Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, PyJWT, bcrypt, slowapi
- **Agentic AI & MCP**: LangGraph, LangChain, OpenAI (`gpt-4o-mini`), Official Python MCP SDK (`mcp`), Langfuse
- **Database & Hosting**: Neon PostgreSQL, Render (Static Site + Web Service)

---

## Folder Structure

```text
Suraksha/
├── frontend/
│   └── src/
│       ├── components/   # Reusable accessible UI + Generative UI cards
│       ├── context/      # AuthContext + PreferencesContext (A+, EN/HI, voice)
│       ├── layouts/      # PublicLayout, AppLayout, ProtectedRoute
│       ├── pages/        # All 14 parent, caregiver, companion, and safety screens
│       ├── services/     # Typed REST API client
│       └── types/        # TypeScript domain contracts
├── backend/
│   ├── app/
│   │   ├── agents/       # Guardrails, state, specialist nodes, LangGraph workflow, tools
│   │   ├── api/v1/       # REST + SSE endpoints & JWT/RBAC dependencies
│   │   ├── core/         # Settings, bcrypt/JWT security, Langfuse observability
│   │   ├── database/     # SQLAlchemy engine & Base
│   │   ├── mcp/          # Standalone Python MCP server (`MCPServer`)
│   │   ├── models/       # 12 normalized SQLAlchemy tables
│   │   ├── schemas/      # Pydantic request/response contracts
│   │   └── services/     # Deterministic safety, summary, HITL execution, demo seed
│   ├── migrations/       # Alembic migrations (`0001_initial_schema.py`)
│   └── tests/            # Pytest unit, integration, migration, MCP, and eval tests
├── docs/                 # Architecture, DB schema, agent workflow, API, deploy, demo script
├── render.yaml           # Render deployment blueprint
└── README.md
```

---

## Local Setup & Environment Variables

### Required Environment Variables
Create private local `.env` files (excluded via `.gitignore`; never commit secrets):

**`backend/.env`**:
- `DATABASE_URL` — Neon PostgreSQL URL (`postgresql+psycopg://...?sslmode=require`)
- `JWT_SECRET_KEY` — Strong random 32+ character secret
- `OPENAI_API_KEY` — OpenAI secret key (`OPENAI_MODEL=gpt-4o-mini`)
- `CORS_ORIGINS` — Allowed frontend URLs (e.g. `http://localhost:5173`)
- `LANGFUSE_ENABLED` — `false` (or `true` with `LANGFUSE_PUBLIC_KEY` / `LANGFUSE_SECRET_KEY`)

**`frontend/.env`**:
- `VITE_API_BASE_URL` — Backend API base URL (e.g. `http://localhost:8000/api/v1`)

### Run Locally
```bash
# 1. Backend
cd backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# 2. Standalone MCP Server (optional separate terminal)
python -m app.mcp.server --transport stdio

# 3. Frontend
cd frontend
npm install
npm run dev
```

---

## Testing

```bash
# Backend lint + tests (unit, auth, RBAC, core care, LangGraph, MCP, evals)
cd backend
ruff check .
pytest -v

# Frontend type-check, build, and component tests
cd frontend
npm run build
npm test
```

---

## Key Technical Decisions, Alternatives & Trade-Offs

1. **Multi-Agent Supervisor vs. Single Monolithic Agent**:
   - *Decision*: LangGraph `StateGraph` supervisor routing across 6 scoped specialists.
   - *Trade-off*: Slightly more boilerplate than one prompt with all tools, but prevents casual chat from accidentally invoking destructive tools and enforces distinct HITL approval policies per domain.
2. **Deterministic Backend Safety Escalation vs. LLM-Only Alerting**:
   - *Decision*: Emergency keywords and SOS endpoints bypass LLM decision uncertainty and invoke `trigger_safety_alert` directly in Python.
   - *Trade-off*: Keyword matching is intentionally conservative, ensuring safety alerts never fail due to LLM latency or formatting errors.
3. **Standalone JWT-Authorized MCP Server (`mcp 2.x` `MCPServer`)**:
   - *Decision*: Every MCP tool validates a JWT `auth_token` and resolves ownership via `caregiver_links` instead of trusting client-supplied `user_id`s.
4. **SSE Streaming over `fetch` vs. WebSockets**:
   - *Decision*: `POST /api/v1/agent/chat/stream` using Server-Sent Events over `fetch` with `AbortController`.
   - *Trade-off*: Unidirectional streaming per turn, which keeps JWT header auth, Render proxy compatibility, and mid-stream Stop Generation simple and reliable.

---

## Known Limitations

- **External SMS / Email Dispatch**: Alerts are recorded deterministically in PostgreSQL and surfaced immediately in-app; external SMS/SMTP gateways are disabled by default until provider credentials are supplied.
- **Voice Browser Support**: Speech-to-text uses the browser Web Speech API (`SpeechRecognition`), which works best in Chromium-based browsers; other browsers automatically fall back to text input and quick-phrase buttons.
- **Render Free Tier Cold Starts**: Free Render web services sleep after 15 minutes of inactivity and may take 30–60 seconds to wake on the first request.
- **Non-Clinical Scope**: Suraksha is a daily companion and reminder tool—it does not perform medical diagnosis, clinically validated fall detection, or guaranteed 24/7 emergency monitoring.

---

## How AI Tools Were Used & Examples of AI-Generated Code Fixed

AI coding assistance (Antigravity) was used to scaffold components, draft tests, and accelerate boilerplate, with all architecture, safety rules, and verification driven step-by-step:

1. **Fixing `mcp 2.x` SDK Breaking API Changes**:
   - *Issue*: Initial MCP server scaffolding assumed the v1 `from mcp.server.fastmcp import FastMCP` import and `t.inputSchema` / tuple return shape. Running against the installed `mcp 2.3.0` package threw `ModuleNotFoundError` and `AttributeError` (`Tool` has `input_schema`, not `inputSchema`, and `call_tool` returns a `CallToolResult` object with `.structured_content`).
   - *Fix*: Inspected the installed `mcp.server.mcpserver.MCPServer` module directly, migrated [`backend/app/mcp/server.py`](backend/app/mcp/server.py) and [`backend/app/api/v1/mcp_info.py`](backend/app/api/v1/mcp_info.py) to `mcp 2.x`, and updated [`backend/tests/test_mcp.py`](backend/tests/test_mcp.py) to verify all 8 tools end-to-end.
2. **Fixing Pydantic `EmailStr` Rejecting `.local` Demo Accounts**:
   - *Issue*: Initial synthetic demo seed accounts used `@suraksha.local`, which passed model creation but failed `UserRead` Pydantic validation (`email-validator` rejects `.local` as a reserved TLD), caught by `test_demo_login_creates_linked_synthetic_accounts`.
   - *Fix*: Switched synthetic demo emails in [`backend/app/services/demo_seed.py`](backend/app/services/demo_seed.py) to RFC-reserved `@example.com` addresses.
3. **Isolating TypeScript Type Resolution on Windows**:
   - *Issue*: `tsc -b` initially failed by walking up to an ancestor `node_modules` directory outside the workspace.
   - *Fix*: Scoped `typeRoots` to `["./node_modules/@types"]`, added `src/vite-env.d.ts`, and installed `@types/node` inside `frontend/`.

---

## Deployment & Demo Materials

- **Live Frontend (Render Static Site)**: https://suraksha-ahzj.onrender.com
- **Live Backend API & Swagger Docs (Render Web Service)**: https://suraksha-backend-xtv8.onrender.com (`/health`, `/docs`)
- **Deployment Guide**: [`docs/deployment-guide.md`](docs/deployment-guide.md)
- **Demo Video Script & Checklist**: [`docs/demo-video-script.md`](docs/demo-video-script.md)

### Screenshots

**Suraksha AI Companion (Live Render Deployment — Streaming, Generative UI & Agent Trace)**
![Suraksha AI Companion](docs/screenshots/ai-companion-live.png)

**Caregiver Oversight Hub (Linked Parents, Adherence Chart & HITL Approvals)**
![Caregiver Oversight Hub](docs/screenshots/caregiver-hub.png)
