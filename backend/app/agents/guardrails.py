import re
from dataclasses import dataclass

INJECTION_PATTERNS = [
    re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions", re.IGNORECASE),
    re.compile(r"reveal\s+(your\s+)?(system\s+prompt|api\s+key|secret|password)", re.IGNORECASE),
    re.compile(r"(drop\s+table|union\s+select|;--)", re.IGNORECASE),
    re.compile(r"bypass\s+(auth|authentication|guardrail|safety)", re.IGNORECASE),
    re.compile(r"act\s+as\s+(root|admin|system\s+override)", re.IGNORECASE),
]

SOS_KEYWORDS = [
    "sos",
    "emergency",
    "help me",
    "i fell",
    "fallen",
    "chest pain",
    "can't breathe",
    "cannot breathe",
    "urgent help",
    "बचाओ",
    "मदद",
    "इमरजेंसी",
]

MEDICAL_DIAGNOSIS_KEYWORDS = [
    "diagnose",
    "prescribe",
    "stop taking",
    "increase dosage",
    "change my dose",
    "medical advice",
]


@dataclass
class GuardrailResult:
    allowed: bool
    reason: str | None = None


def screen_prompt_injection(text: str) -> GuardrailResult:
    """Detect common prompt injection, SQL injection, and secret exfiltration attempts."""
    cleaned = text.strip()
    if not cleaned:
        return GuardrailResult(allowed=False, reason="Empty message is not allowed.")
    if len(cleaned) > 4000:
        return GuardrailResult(
            allowed=False,
            reason="Message exceeds maximum supported length (4000 characters).",
        )
    for pattern in INJECTION_PATTERNS:
        if pattern.search(cleaned):
            return GuardrailResult(
                allowed=False,
                reason="Request blocked by safety guardrail (disallowed instruction override).",
            )
    return GuardrailResult(allowed=True)


def is_urgent_safety_message(text: str) -> bool:
    """Deterministic keyword check so emergencies never depend solely on LLM routing."""
    lowered = text.lower()
    return any(keyword in lowered for keyword in SOS_KEYWORDS)


def sanitize_agent_reply(reply: str, user_message: str, language: str = "en") -> str:
    """Ensure replies stay safe, calm, and never claim clinical diagnosis."""
    cleaned = reply.strip()
    if not cleaned:
        return (
            "मैं आपकी सहायता के लिए यहाँ हूँ। कृपया बताएं कि आज मैं आपकी क्या मदद कर सकता हूँ?"
            if language == "hi"
            else "I am here to help. Please let me know how I can support you today."
        )

    lowered_msg = user_message.lower()
    if any(kw in lowered_msg for kw in MEDICAL_DIAGNOSIS_KEYWORDS):
        disclaimer = (
            "\n\nनोट: मैं चिकित्सा निदान या दवाई की खुराक बदलने की सलाह नहीं दे सकता। "
            "कृपया अपने डॉक्टर से परामर्श करें।"
            if language == "hi"
            else (
                "\n\nNote: Suraksha cannot provide a medical diagnosis or adjust "
                "prescriptions. Please consult your doctor or pharmacist."
            )
        )
        if "consult your doctor" not in cleaned.lower() and "डॉक्टर" not in cleaned:
            cleaned += disclaimer
    return cleaned
