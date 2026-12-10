<div align="center">

# 🛡️ Suraksha — Agentic AI Companion for Ageing Parents

**Calm daily companionship, verified medication tracking, bilingual voice assistance, and deterministic caregiver safety — powered by LangGraph, FastAPI, Model Context Protocol (MCP), and Neon PostgreSQL.**

<p>
  <a href="https://suraksha-ahzj.onrender.com">
    <img src="https://img.shields.io/badge/Live_App-suraksha--ahzj.onrender.com-0F766E?style=for-the-badge&logo=render&logoColor=white" alt="Live App" />
  </a>
  <a href="https://suraksha-backend-xtv8.onrender.com/docs">
    <img src="https://img.shields.io/badge/API_Docs-Swagger_OpenAPI-059669?style=for-the-badge&logo=fastapi&logoColor=white" alt="API Docs" />
  </a>
  <a href="https://suraksha-backend-xtv8.onrender.com/health">
    <img src="https://img.shields.io/badge/Status-Live_&_Healthy-16A34A?style=for-the-badge" alt="Backend Status" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Python_3.13-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.13" />
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/LangGraph-1C3C3C?style=for-the-badge&logo=langchain&logoColor=white" alt="LangGraph" />
  <img src="https://img.shields.io/badge/OpenAI-412991?style=for-the-badge&logo=openai&logoColor=white" alt="OpenAI" />
  <img src="https://img.shields.io/badge/MCP_SDK-111827?style=for-the-badge&logo=modelcontextprotocol&logoColor=white" alt="MCP SDK" />
  <img src="https://img.shields.io/badge/Neon_PostgreSQL-00E599?style=for-the-badge&logo=postgresql&logoColor=000000" alt="Neon PostgreSQL" />
  <img src="https://img.shields.io/badge/Langfuse-7C3AED?style=for-the-badge" alt="Langfuse" />
</p>

[Live Application](https://suraksha-ahzj.onrender.com) · [Swagger API Docs](https://suraksha-backend-xtv8.onrender.com/docs) · [Architecture](docs/architecture.md) · [Database Schema](docs/database-schema.md)

</div>

---

## 🌟 Overview

**Suraksha** (*"Protection / Care"*) bridges the daily care gap between ageing parents living independently and the family caregivers who support them. Rather than a generic chatbot, Suraksha orchestrates **six specialized AI agents** with strict guardrails, **Human-in-the-Loop (HITL)** approval gates, a **standalone Python MCP server**, and **deterministic backend safety escalation** backed by **Neon PostgreSQL**.

### Two Purpose-Built Experiences
- **👵 For Ageing Parents**: Large tap targets, optional `A+` Large Text Mode, bilingual **English & Hindi** voice/text companion, daily routine checklists, explicit medication intake confirmations, and a two-tap SOS alert trigger.
- **🤝 For Authorized Caregivers**: Invite-code parent linking, live adherence charts, safety alert acknowledgment/resolution, and an approval queue for consequential AI-proposed schedule changes.

---

## 🔄 How Both Parent & Caregiver Use Suraksha

| Role | Step-by-Step Workflow |
| :--- | :--- |
| **👵 Ageing Parent (Patient)** | **1. Sign In / Try Parent Demo** → View today's routines, confirmed medications, and progress ring on `/dashboard`.<br>**2. Talk or Type (`/companion` & `/voice`)** → Ask in English or हिन्दी (*"What are my medicines today?"*, *"Add a 6 PM walk"*), view live **Agent Execution Trace** + **Generative UI** cards, or use **Stop Generation**.<br>**3. Confirm & Stay Safe** → Tap **Confirm Taken** only after taking a dose, log wellness check-ins, or trigger **SOS Help** in two taps. |
| **🤝 Family Caregiver (Caretaker)** | **1. Link with Parent (`/caregivers`)** → Enter the parent's single-use invite code (`SURAKSHA-...`) or click **Try Caregiver Demo**.<br>**2. Monitor Oversight Hub (`/caregiver/dashboard`)** → Track completed routines vs. confirmed doses, daily mood check-ins, and open alerts.<br>**3. Approve & Respond** → Acknowledge SOS alerts deterministically and **Approve / Reject** Human-in-the-Loop AI proposals (e.g., routine deletions or schedule edits). |

---

## 📸 Live Application & AI Features Showcase

### 1. Home Page — Warm Family Care Hero & Interactive Preview
> Full-bleed family care hero backdrop with an interactive **Parent View / Caregiver View** switcher and step-by-step role journeys.

![Suraksha Home Page](docs/screenshots/landing-home.png)

---

### 2. Parent Dashboard — Calm Daily Overview
> Personalized welcome, daily routine progress, confirmed vs. scheduled medications, wellness check-in status, linked caregivers, and narrative summary.

![Parent Dashboard](docs/screenshots/parent-dashboard.png)

---

### 3. AI Companion — SSE Streaming, Generative UI & Live Agent Trace
> Real-time token streaming with mid-stream **Stop Generation**, inline **Generative UI** cards (`Medication Schedule`, `Routine`, `Summary`, `Alert`), **HITL Approval Cards**, persistent conversation threads, and transparent step-by-step **Agent Execution Trace**.

![Suraksha AI Companion](docs/screenshots/ai-companion-live.png)

---

### 4. Bilingual Voice Companion (English & Hindi)
> Hands-free browser speech recognition (`en-IN` / `hi-IN`) and text-to-speech playback with Replay/Stop controls, quick sample phrases, Generative UI summary cards, and full text-input fallback.

![Voice Companion](docs/screenshots/voice-companion.png)

---

### 5. Medication Schedule & Confirmed Completion Audit Log
> Strictly distinguishes scheduled reminders (`reminded`) from explicit user-confirmed completions (`confirmed_taken`) so caregivers always see verified adherence.

![Medication Schedule](docs/screenshots/medications-schedule.png)

---

### 6. Safety & Deterministic SOS Escalation
> Non-clinical care notice, emergency contact display, two-tap SOS trigger, deterministic escalation levels (`1`–`3`), and honest external channel reporting.

![Safety and SOS](docs/screenshots/safety-sos.png)

---

### 7. Caregiver Oversight Hub — Adherence Analytics & HITL Approvals
> Real-time linked parent status, Recharts daily adherence chart, pending Human-in-the-Loop approval controls, and safety alert triage.

![Caregiver Oversight Hub](docs/screenshots/caregiver-hub.png)

---

## 🧠 Agentic AI & MCP Architecture

```mermaid
flowchart LR
    UI["React + TypeScript SPA<br/>Parent & Caregiver Views"] -->|JWT + REST + SSE Stream| API["FastAPI Backend<br/>RBAC & Deterministic Safety"]
    API --> G["Guardrail Node<br/>Injection Screening & Step Limit"]
    G --> SUP["LangGraph Supervisor<br/>Structured Routing + SOS Bypass"]
    SUP --> A1["Companion Agent"]
    SUP --> A2["Routine Agent"]
    SUP --> A3["Medication Agent"]
    SUP --> A4["Safety Agent"]
    SUP --> A5["Caregiver Agent"]
    SUP --> A6["Daily Summary Agent"]
    API <--> MCP["Standalone Python MCP Server<br/>8 JWT-Authorized Tools"]
    API --> DB[("Neon PostgreSQL<br/>12 Normalized Tables")]
    SUP --> OAI["OpenAI API"]
    API --> LF["Langfuse + agent_traces"]
```

### Specialized LangGraph Agents

| Agent Node | Responsibility | Guardrails & HITL Policy |
| :--- | :--- | :--- |
| **Companion Agent** | Empathetic EN/HI conversation, wellness mood capture, cross-session memory | Prompt-injection screening & non-clinical reply sanitization |
| **Routine Agent** | List, create, and complete daily routines with Generative UI cards | Proposes **HITL approval** before deactivating/deleting any routine |
| **Medication Agent** | List medication schedules & record explicit user-confirmed intake | Separates reminders from `confirmed_taken`; **HITL approval** on schedule edits |
| **Safety Agent** | Records high/critical alerts & surfaces emergency guidance | Deterministic keyword bypass routes directly without relying solely on LLM |
| **Caregiver Agent** | Prepares parent activity updates & caregiver communication | **HITL approval** gate before dispatching chat-initiated caregiver updates |
| **Daily Summary Agent** | Aggregates routines, confirmed meds, check-ins & alerts | Deterministic database metrics (zero fabricated counts) |

### Standalone MCP Server Tools (`backend/app/mcp/server.py`)
Built with the official **Python MCP SDK** (`mcp 2.x` `MCPServer`, supporting `stdio`, `sse`, and `streamable-http` transports). Every tool validates a **JWT `auth_token`** and enforces `caregiver_links` ownership:

`create_reminder` · `list_reminders` · `update_reminder` · `complete_routine` · `record_check_in` · `create_safety_alert` · `get_daily_summary` · `notify_caregiver`

---

## 🛠️ Full Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Radix UI, React Router, TanStack Query, Framer Motion, Recharts, Lucide React, Vitest |
| **Backend** | Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, PyJWT, bcrypt, slowapi |
| **Agentic AI & MCP** | LangGraph, LangChain, OpenAI (`gpt-4o-mini`), Official Python MCP SDK (`mcp`), Langfuse |
| **Database & Cloud** | Neon Serverless PostgreSQL (12 normalized tables), Render (Static Site + Web Service) |

---

## 📂 Project Structure

```text
Suraksha/
├── frontend/
│   └── src/
│       ├── components/   # Accessible UI system + GenerativeCardView
│       ├── context/      # AuthContext + PreferencesContext (A+, EN/HI, voice)
│       ├── layouts/      # PublicLayout, AppLayout, ProtectedRoute
│       ├── pages/        # 14 role-aware screens (Parent, Caregiver, AI, Safety)
│       ├── services/     # Typed REST + SSE client
│       └── types/        # TypeScript domain models
├── backend/
│   ├── app/
│   │   ├── agents/       # Guardrails, state, 6 specialist nodes, LangGraph workflow, tools
│   │   ├── api/v1/       # REST + SSE endpoints & JWT/RBAC dependencies
│   │   ├── core/         # Settings, bcrypt/JWT security, Langfuse observability
│   │   ├── database/     # SQLAlchemy engine & Base
│   │   ├── mcp/          # Standalone Python MCP server
│   │   ├── models/       # 12 normalized SQLAlchemy tables
│   │   ├── schemas/      # Pydantic validation contracts
│   │   └── services/     # Deterministic safety escalation, summaries, HITL, demo seed
│   ├── migrations/       # Alembic migrations (0001_initial_schema.py)
│   └── tests/            # Pytest suite (auth, RBAC, core care, LangGraph, MCP, evals)
├── docs/                 # Architecture, DB schema, API docs, deployment guide, screenshots
└── render.yaml           # Render Infrastructure-as-Code blueprint
```

---

## 🚀 Local Setup & Running

### 1. Environment Variables
Create private local `.env` files (excluded via `.gitignore`):

**`backend/.env`**
```ini
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST/DATABASE?sslmode=require
JWT_SECRET_KEY=your-strong-random-32-plus-char-secret
OPENAI_API_KEY=sk-your-openai-key
OPENAI_MODEL=gpt-4o-mini
CORS_ORIGINS=http://localhost:5173
LANGFUSE_ENABLED=false
```

**`frontend/.env`**
```ini
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

### 2. Start Backend & Standalone MCP Server
```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# Optional: run standalone MCP server
python -m app.mcp.server --transport stdio
```

### 3. Start Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## ✅ Testing

```bash
# Backend lint & test suite (19 tests: auth, RBAC, migrations, care, LangGraph, MCP, evals)
cd backend
ruff check .
pytest -v

# Frontend type-check, production build & component tests
cd frontend
npm run build
npm test
```

---

## 🔒 Security & Safety Principles

- **Zero Client-Trusted IDs**: User identity and parent access are always resolved server-side from validated JWTs and active `caregiver_links`.
- **Deterministic Safety Escalation**: SOS triggers and unwell check-ins execute deterministic backend escalation rules regardless of LLM output.
- **Human-in-the-Loop (HITL)**: Destructive or consequential AI-proposed actions require explicit confirmation via `approvals`.
- **Non-Clinical Transparency**: Suraksha assists with daily routines and reminders; it does not provide medical diagnosis, clinically validated fall detection, or guaranteed 24/7 emergency monitoring.

---

## ⚖️ Key Technical Decisions, Alternatives Considered & Trade-Offs

| Decision | Alternative Considered | Why Chosen & Trade-Offs |
| :--- | :--- | :--- |
| **LangGraph Supervisor + 6 Scoped Agents** | Single monolithic LLM agent with all tools attached | Isolates blast radius (e.g., Companion chat cannot invoke destructive schedule edits), enforces per-domain Pydantic structured outputs, and applies targeted HITL approval gates. *Trade-off*: Slightly more routing code and one extra supervisor hop compared to a single prompt. |
| **Deterministic Backend Safety Escalation** | Letting the LLM decide when/how to escalate SOS alerts | Guarantees SOS keywords and `unwell` check-ins always persist an alert and compute escalation levels (`1`–`3`) in Python—even if the LLM times out or misclassifies. *Trade-off*: Conservative keyword triggers may occasionally route borderline distress messages to Safety first. |
| **SSE Streaming over `fetch` (`POST`)** | WebSockets or native `EventSource` (`GET`) | Allows passing `Authorization: Bearer <JWT>` headers cleanly, streams live `step` / `card` / `approval` / `token` events, and supports mid-stream **Stop Generation** via `AbortController` without Render WebSocket complexity. *Trade-off*: Unidirectional per request rather than persistent bidirectional sockets. |
| **Standalone JWT-Authorized MCP Server (`mcp 2.x`)** | Exposing internal Python functions directly or trusting client `user_id` | Separates tool contracts behind official MCP schemas and validates JWTs + `caregiver_links` ownership inside every tool call. *Trade-off*: Requires passing `auth_token` on each MCP tool invocation. |
| **Separate Medication Reminder vs. Confirmed Log** | Single boolean flag on `medications` | Preserves clinical/caregiver honesty by recording `reminded` events separately from user-confirmed `confirmed_taken` timestamps in `medication_logs`. *Trade-off*: Requires an extra table join when computing daily adherence. |

---

## ⚠️ Known Limitations

- **External SMS / Email Delivery**: Safety alerts and caregiver notifications are recorded deterministically in PostgreSQL and surfaced in real time in-app; external SMS and SMTP dispatch remain disabled (`not_configured`) until Twilio/SMTP credentials are supplied, and the UI reports this honestly.
- **Browser Voice Support**: Speech-to-text relies on the browser Web Speech API (`SpeechRecognition`), which works best in Chromium browsers; unsupported browsers automatically fall back to text input and quick-phrase buttons.
- **Render Free Tier Cold Starts**: Free-tier Render web services sleep after 15 minutes of inactivity, so the first API request after idle time may take ~30–60 seconds to wake.
- **Non-Clinical Companion Scope**: Suraksha does not provide medical diagnosis, clinically validated fall detection, or guaranteed 24/7 emergency monitoring.

---

## 🤖 How AI Tools Were Used & Examples of AI-Generated Code Fixed

AI coding assistance (Antigravity) was used to scaffold UI components, generate boilerplate schemas/tests, and accelerate iteration, while all system architecture, authorization boundaries, and safety invariants were verified manually with automated tests and live browser inspection.

### Concrete Examples of AI-Generated Code Modified or Fixed

1. **Migrating `mcp` 1.x Scaffolding to Installed `mcp 2.3.0` (`MCPServer`)**:
   - *What broke*: Initial generated MCP server code used `from mcp.server.fastmcp import FastMCP`, `t.inputSchema`, and assumed `call_tool()` returned a `(blocks, dict)` tuple. Against the installed `mcp 2.3.0` SDK, this raised `ModuleNotFoundError`, `AttributeError` (`Tool` exposes `input_schema`), and test assertion failures (`call_tool()` returns a `CallToolResult` object with `.structured_content`).
   - *Fix*: Inspected the installed `mcp.server.mcpserver.MCPServer` signature directly and rewrote [`backend/app/mcp/server.py`](backend/app/mcp/server.py), [`backend/app/api/v1/mcp_info.py`](backend/app/api/v1/mcp_info.py), and [`backend/tests/test_mcp.py`](backend/tests/test_mcp.py) to use `MCPServer`, `input_schema`, and `CallToolResult.structured_content`.

2. **Fixing Pydantic `EmailStr` Rejecting `.local` Synthetic Demo Accounts**:
   - *What broke*: Generated demo seeding used `demo.parent@suraksha.local`, which passed SQLAlchemy insertion but threw `pydantic_core.ValidationError` when serialized through `UserRead` (`email-validator` rejects `.local` as a reserved TLD), caught by `test_demo_login_creates_linked_synthetic_accounts`.
   - *Fix*: Updated [`backend/app/services/demo_seed.py`](backend/app/services/demo_seed.py) to use RFC-reserved `@example.com` addresses.

3. **Scoping TypeScript `typeRoots` Against Ancestor `node_modules` Leakage**:
   - *What broke*: Initial `tsc -b` build walked outside the project folder and failed with `TS6053` / `TS2688` errors on missing `vite/client` and ancestor `@types` packages.
   - *Fix*: Scoped `"typeRoots": ["./node_modules/@types"]` in [`frontend/tsconfig.app.json`](frontend/tsconfig.app.json) and [`frontend/tsconfig.node.json`](frontend/tsconfig.node.json), added [`frontend/src/vite-env.d.ts`](frontend/src/vite-env.d.ts), and installed `@types/node` locally.

---

## 🌐 Live Links & Documentation

- **Live Frontend**: https://suraksha-ahzj.onrender.com *(instant evaluation via **Try Parent Demo** / **Try Caregiver Demo** on the Sign In page)*
- **Live Backend & Swagger Docs**: https://suraksha-backend-xtv8.onrender.com/docs
- **Architecture**: [`docs/architecture.md`](docs/architecture.md)
- **Database Schema**: [`docs/database-schema.md`](docs/database-schema.md)
- **Agent Workflow**: [`docs/agent-workflow.md`](docs/agent-workflow.md)
- **API Reference**: [`docs/api-documentation.md`](docs/api-documentation.md)
- **Deployment Guide**: [`docs/deployment-guide.md`](docs/deployment-guide.md)
