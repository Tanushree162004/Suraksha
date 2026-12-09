# Database Schema — Suraksha

Suraksha uses **Neon PostgreSQL** via **SQLAlchemy 2** and **Alembic** migrations (`backend/migrations/versions/0001_initial_schema.py`).

## Normalized Tables (12)

1. **`users`** — Registered Parent and Caregiver accounts (`id`, `full_name`, `email` [unique], `hashed_password`, `role`, `phone`, `preferred_language`, `emergency_contact_name`, `emergency_contact_phone`, `is_active`, `created_at`, `updated_at`).
2. **`caregiver_links`** — Authorized links between Parents and Caregivers (`id`, `parent_id` FK, `caregiver_id` FK nullable, `relationship_label`, `invite_code` [unique], `status`, `can_approve_actions`, `created_at`, `updated_at`).
3. **`routines`** — Daily/recurring parent routines (`id`, `parent_id` FK, `title`, `description`, `scheduled_time`, `frequency`, `is_active`, `last_completed_at`, `created_at`, `updated_at`).
4. **`medications`** — Medication schedules (`id`, `parent_id` FK, `name`, `dosage`, `schedule_time`, `instructions`, `is_active`, `created_at`, `updated_at`).
5. **`medication_logs`** — Distinct reminder vs. confirmed-taken history (`id`, `medication_id` FK, `parent_id` FK, `status` [`reminded` | `confirmed_taken` | `skipped`], `notes`, `logged_at`, `created_at`, `updated_at`).
6. **`check_ins`** — Daily mood & energy logs (`id`, `parent_id` FK, `mood`, `energy_level`, `notes`, `created_at`, `updated_at`).
7. **`alerts`** — Deterministic SOS & wellness alerts (`id`, `parent_id` FK, `severity`, `status`, `source`, `message`, `escalation_level`, `notification_status`, `acknowledged_by` FK, `acknowledged_at`, `resolved_at`, `created_at`, `updated_at`).
8. **`approvals`** — Human-in-the-Loop approval records (`id`, `parent_id` FK, `conversation_id` FK, `action_type`, `summary`, `payload` JSON, `status`, `decided_by` FK, `decided_at`, `created_at`, `updated_at`).
9. **`conversations`** — Persistent AI companion threads (`id`, `user_id` FK, `title`, `memory_summary`, `created_at`, `updated_at`).
10. **`messages`** — Conversation messages (`id`, `conversation_id` FK, `role`, `content`, `metadata_json` JSON, `created_at`, `updated_at`).
11. **`activity_logs`** — Audit trail across care actions (`id`, `user_id` FK, `parent_id` FK, `action`, `entity_type`, `entity_id`, `details` JSON, `created_at`, `updated_at`).
12. **`agent_traces`** — Agent observability records (`id`, `conversation_id` FK, `user_id` FK, `agent_name`, `intent`, `steps_json` JSON, `total_tokens`, `latency_ms`, `status`, `error_message`, `created_at`, `updated_at`).
