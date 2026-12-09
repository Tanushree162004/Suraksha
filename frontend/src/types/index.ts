export type UserRole = "parent" | "caregiver";
export type LanguageCode = "en" | "hi";

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  preferred_language: LanguageCode;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Routine {
  id: string;
  parent_id: string;
  title: string;
  description?: string | null;
  scheduled_time: string;
  frequency: string;
  is_active: boolean;
  completed_today: boolean;
  last_completed_at?: string | null;
}

export interface Medication {
  id: string;
  parent_id: string;
  name: string;
  dosage: string;
  schedule_time: string;
  instructions?: string | null;
  is_active: boolean;
  reminder_sent_today: boolean;
  confirmed_today: boolean;
}

export interface MedicationLog {
  id: string;
  medication_id: string;
  medication_name?: string;
  status: "reminded" | "confirmed_taken" | "skipped";
  notes?: string | null;
  logged_at: string;
}

export interface CheckIn {
  id: string;
  parent_id: string;
  mood: "great" | "good" | "okay" | "low" | "unwell";
  energy_level: number;
  notes?: string | null;
  created_at: string;
}

export interface SafetyAlert {
  id: string;
  parent_id: string;
  severity: "low" | "medium" | "high" | "critical";
  status: "open" | "acknowledged" | "resolved";
  source: "sos_button" | "agent" | "system";
  message: string;
  escalation_level: number;
  notification_status: string;
  created_at: string;
  acknowledged_at?: string | null;
  resolved_at?: string | null;
}

export interface CaregiverLink {
  id: string;
  parent_id: string;
  caregiver_id?: string | null;
  parent_name?: string | null;
  caregiver_name?: string | null;
  caregiver_email?: string | null;
  relationship_label: string;
  invite_code: string;
  status: "pending" | "active" | "revoked";
  can_approve_actions: boolean;
  created_at: string;
}

export interface ApprovalRequest {
  id: string;
  parent_id: string;
  conversation_id?: string | null;
  action_type: string;
  summary: string;
  payload: Record<string, unknown>;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  decided_at?: string | null;
}

export interface AgentStepEvent {
  step: number;
  agent: string;
  action: string;
  tool?: string;
  status: "running" | "completed" | "blocked" | "awaiting_approval" | "error";
  detail?: string;
}

export interface ChatCardPayload {
  type: "routine" | "medication" | "check_in" | "alert" | "approval" | "summary";
  title: string;
  data: Record<string, unknown>;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
  steps?: AgentStepEvent[];
  cards?: ChatCardPayload[];
  approval?: ApprovalRequest | null;
}

export interface Conversation {
  id: string;
  title: string;
  updated_at: string;
}

export interface DailySummary {
  date: string;
  parent_name: string;
  routines_completed: number;
  routines_total: number;
  medications_confirmed: number;
  medications_total: number;
  latest_check_in?: CheckIn | null;
  open_alerts_count: number;
  narrative_summary: string;
}
