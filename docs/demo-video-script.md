# Demo Video Script & Recording Checklist (2–5 Minutes)

> **Mandatory Nebula9 Submission Rule**: Submissions without BOTH a working live deployment link AND a demo video with **visible face cam throughout the explanation** will be rejected. Upload to Google Drive with sharing set to **"Anyone with the link – Viewer"**.

## Pre-Recording Checklist
- [ ] Face cam positioned clearly in the corner (OBS / Loom / Zoom / Windows Camera).
- [ ] Live Render frontend URL open in browser (woken up beforehand so there is no cold-start delay).
- [ ] VS Code / editor open to `backend/app/agents/workflows/suraksha_graph.py` and `backend/app/mcp/server.py` for the code walkthrough.
- [ ] Test audio clarity before recording.

## Recommended 3.5-Minute Script

### 0:00 – 0:40 | Problem & Introduction
- Introduce yourself and **Suraksha**: *"An agentic AI companion for ageing parents and their authorized caregivers."*
- Explain why a simple chatbot isn't enough: older adults need routine & confirmed medication tracking, bilingual voice/text help, Human-in-the-Loop approvals for risky changes, and deterministic safety escalation that never depends solely on an LLM.

### 0:40 – 2:00 | Live Application Walkthrough
1. Open the live **Landing Page** → click **Sign In** → click **Try Parent Demo**.
2. Show the **Parent Dashboard** (Today's Routines, Confirmed Medications vs. Reminders, Check-In status, Open Alerts).
3. Open **AI Companion** (`/companion`):
   - Ask *"Add a 6:00 PM evening walk routine"* → show live **Agent Execution Trace** panel (`Guardrail → Supervisor → Routine Agent`) and the **Generative UI** card.
   - Ask *"Delete my evening walk routine"* → show the **Human-in-the-Loop Approval Card** pausing instead of silently deleting.
   - Click **Voice Helper** (`/voice`) and switch between English & Hindi (`en-IN` / `hi-IN`).
4. Click **SOS Help** (`/safety`) → trigger an alert → sign in with **Try Caregiver Demo** on **Caregiver Hub** (`/caregiver/dashboard`) to show the live alert & acknowledge flow.

### 2:00 – 2:55 | Code Walkthrough (One Interesting Part)
- Show [`backend/app/agents/workflows/suraksha_graph.py`](../backend/app/agents/workflows/suraksha_graph.py) and [`backend/app/agents/nodes/specialists.py`](../backend/app/agents/nodes/specialists.py):
  - Point out `guardrail_node` (prompt-injection check + `max_steps` loop limit), `supervisor_node` (deterministic SOS bypass + Pydantic `SupervisorDecision` routing), and `trigger_safety_alert` (deterministic backend escalation).
- Briefly show [`backend/app/mcp/server.py`](../backend/app/mcp/server.py) exposing the 8 JWT-authorized tools via the official Python MCP SDK.

### 2:55 – 3:30 | Key Technical Decision & Wrap-up
- Explain why you chose **LangGraph Supervisor + 6 specialized agents + deterministic backend safety** instead of a single monolithic agent:
  - Blast-radius isolation, per-agent tool scoping, explicit HITL checkpoints before destructive edits, and guaranteed deterministic SOS escalation even if an LLM fails or hallucinates.
- Thank the Nebula9 team and close.
