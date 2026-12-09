from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class RoutineCreate(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=1000)
    scheduled_time: str = Field(min_length=3, max_length=20)
    frequency: str = Field(default="daily", max_length=30)
    parent_id: str | None = None


class RoutineUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=1000)
    scheduled_time: str | None = Field(default=None, min_length=3, max_length=20)
    frequency: str | None = Field(default=None, max_length=30)
    is_active: bool | None = None


class RoutineRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    parent_id: str
    title: str
    description: str | None = None
    scheduled_time: str
    frequency: str
    is_active: bool
    completed_today: bool = False
    last_completed_at: datetime | None = None


class MedicationCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    dosage: str = Field(min_length=1, max_length=120)
    schedule_time: str = Field(min_length=3, max_length=20)
    instructions: str | None = Field(default=None, max_length=1000)
    parent_id: str | None = None


class MedicationUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    dosage: str | None = Field(default=None, min_length=1, max_length=120)
    schedule_time: str | None = Field(default=None, min_length=3, max_length=20)
    instructions: str | None = Field(default=None, max_length=1000)
    is_active: bool | None = None


class MedicationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    parent_id: str
    name: str
    dosage: str
    schedule_time: str
    instructions: str | None = None
    is_active: bool
    reminder_sent_today: bool = False
    confirmed_today: bool = False


class MedicationLogCreate(BaseModel):
    status: Literal["reminded", "confirmed_taken", "skipped"] = "confirmed_taken"
    notes: str | None = Field(default=None, max_length=500)


class MedicationLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    medication_id: str
    medication_name: str | None = None
    status: str
    notes: str | None = None
    logged_at: datetime


class CheckInCreate(BaseModel):
    mood: Literal["great", "good", "okay", "low", "unwell"]
    energy_level: int = Field(default=3, ge=1, le=5)
    notes: str | None = Field(default=None, max_length=1000)
    parent_id: str | None = None


class CheckInRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    parent_id: str
    mood: str
    energy_level: int
    notes: str | None = None
    created_at: datetime


class CaregiverInviteCreate(BaseModel):
    relationship_label: str = Field(default="Family Caregiver", min_length=2, max_length=80)
    can_approve_actions: bool = True


class CaregiverAcceptRequest(BaseModel):
    invite_code: str = Field(min_length=4, max_length=40)


class CaregiverLinkRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    parent_id: str
    caregiver_id: str | None = None
    parent_name: str | None = None
    caregiver_name: str | None = None
    caregiver_email: str | None = None
    relationship_label: str
    invite_code: str
    status: str
    can_approve_actions: bool
    created_at: datetime


class SafetyAlertCreate(BaseModel):
    message: str = Field(default="SOS assistance requested", min_length=2, max_length=1000)
    severity: Literal["low", "medium", "high", "critical"] = "critical"
    parent_id: str | None = None


class SafetyAlertRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    parent_id: str
    severity: str
    status: str
    source: str
    message: str
    escalation_level: int
    notification_status: str
    acknowledged_at: datetime | None = None
    resolved_at: datetime | None = None
    created_at: datetime


class ApprovalRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    parent_id: str
    conversation_id: str | None = None
    action_type: str
    summary: str
    payload: dict[str, Any]
    status: str
    created_at: datetime
    decided_at: datetime | None = None


class DailySummaryRead(BaseModel):
    date: str
    parent_name: str
    routines_completed: int
    routines_total: int
    medications_confirmed: int
    medications_total: int
    latest_check_in: CheckInRead | None = None
    open_alerts_count: int
    narrative_summary: str


class ActivityLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    parent_id: str
    action: str
    entity_type: str
    entity_id: str | None = None
    details: dict[str, Any]
    created_at: datetime
