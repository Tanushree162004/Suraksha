# API Documentation — Suraksha (`v0.2.0`)

Interactive Swagger UI is served at `/docs` and OpenAPI JSON at `/openapi.json`.

## Authentication & Users (`/api/v1`)
| Method | Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Backend + database health probe |
| `POST` | `/api/v1/auth/register` | Public | Register Parent or Caregiver account |
| `POST` | `/api/v1/auth/login` | Public | Email/password login returning JWT |
| `POST` | `/api/v1/auth/demo-login` | Public | Synthetic non-personal demo login (`parent` / `caregiver`) |
| `GET` | `/api/v1/auth/me` | JWT | Current authenticated user profile |
| `PATCH` | `/api/v1/users/me` | JWT | Update profile & emergency contact details |

## Caregiver Links, Care & Safety (`/api/v1`)
| Method | Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/caregivers` | JWT | List parent/caregiver links |
| `POST` | `/api/v1/caregivers/invite` | Parent | Create single-use invite code |
| `POST` | `/api/v1/caregivers/accept` | Caregiver | Accept invite code |
| `POST` | `/api/v1/caregivers/{id}/revoke` | Parent | Revoke caregiver link |
| `GET/POST` | `/api/v1/routines` | JWT | List or create daily routines |
| `PATCH/DELETE` | `/api/v1/routines/{id}` | JWT | Update or deactivate routine |
| `POST` | `/api/v1/routines/{id}/complete` | JWT | Mark routine completed today |
| `GET/POST` | `/api/v1/medications` | JWT | List or add medication schedules |
| `POST` | `/api/v1/medications/{id}/remind` | JWT | Log scheduled reminder (`reminded`) |
| `POST` | `/api/v1/medications/{id}/confirm` | JWT | Record user-confirmed intake (`confirmed_taken`) |
| `GET` | `/api/v1/medications/logs` | JWT | Reminder & confirmation audit history |
| `GET/POST` | `/api/v1/check-ins` | JWT | Wellness check-in (triggers alert on `unwell`) |
| `GET` | `/api/v1/alerts` | JWT | List safety alerts |
| `GET` | `/api/v1/alerts/channels` | JWT | Inspect external SMS/SMTP configuration status |
| `POST` | `/api/v1/alerts/sos` | JWT | Trigger deterministic SOS alert & escalation |
| `POST` | `/api/v1/alerts/{id}/acknowledge` | JWT | Acknowledge open alert |
| `POST` | `/api/v1/alerts/{id}/resolve` | JWT | Resolve alert |
| `GET` | `/api/v1/approvals` | JWT | List HITL approvals |
| `POST` | `/api/v1/approvals/{id}/approve` | JWT | Approve & execute queued action |
| `POST` | `/api/v1/approvals/{id}/reject` | JWT | Reject queued action |
| `GET` | `/api/v1/summaries/today` | JWT | Daily summary metrics + narrative |
| `GET` | `/api/v1/activity` | JWT | Audit activity logs |

## Agentic AI & MCP (`/api/v1`)
| Method | Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/agent/chat` | JWT | Synchronous LangGraph multi-agent turn |
| `POST` | `/api/v1/agent/chat/stream` | JWT | SSE streaming (`step`, `card`, `approval`, `token`, `done`) |
| `GET` | `/api/v1/agent/conversations` | JWT | List user's saved conversations |
| `GET` | `/api/v1/agent/conversations/{id}/messages` | JWT | Load conversation history |
| `GET` | `/api/v1/agent/traces` | JWT | Inspect recent agent execution traces |
| `GET` | `/api/v1/mcp/tools` | JWT | Inspect tools registered on the standalone MCP server |
