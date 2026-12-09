# System Architecture — Suraksha

## High-Level Overview

Suraksha separates concerns across four layers:

1. **Frontend SPA (`frontend/`)**: Accessible React + TypeScript application tailored for older adults (large typography, calm palette, bilingual voice input/output) and caregivers (monitoring, approvals, alert response). Communicates with FastAPI over REST and Server-Sent Events (SSE) for real-time agent streaming and cancellation.
2. **FastAPI Core Backend (`backend/app/`)**: Handles JWT authentication, bcrypt password hashing, RBAC (`parent` / `caregiver`), caregiver link authorization, deterministic safety escalation, REST APIs, and LangGraph execution.
3. **LangGraph Multi-Agent Orchestrator (`backend/app/agents/`)**: A Supervisor routes user intents across 6 specialized agents (Companion, Routine, Medication, Safety, Caregiver, Daily Summary) with Pydantic structured outputs, prompt-injection guardrails, bounded retries, explicit step limits, and Human-in-the-Loop (HITL) checkpoints.
4. **Standalone Python MCP Server (`backend/app/mcp/`)**: Exposes Suraksha tools over the official Model Context Protocol SDK with strict input schemas and server-side ownership checks.
5. **Neon PostgreSQL (`backend/app/models/`, `migrations/`)**: Stores 12 normalized tables including users, caregiver links, routines, medications, medication logs, check-ins, alerts, approvals, conversations, messages, activity logs, and agent traces.

## Why Multi-Agent Orchestration Is Used

A single monolithic LLM prompt with unrestricted tools creates unnecessary risk when serving elderly users:
- **Blast-radius isolation**: The Companion Agent has conversational tools only, while the Medication and Safety agents operate under stricter schemas and deterministic backend checks.
- **Deterministic safety override**: Safety/SOS requests trigger deterministic Python escalation logic regardless of LLM phrasing variability.
- **Clear HITL boundaries**: Consequential updates (medication schedule edits, routine deletions, caregiver escalations initiated from chat) pause cleanly for user approval before execution.
