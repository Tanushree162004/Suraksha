import re
from typing import Any

from sqlalchemy.orm import Session

from app.agents.guardrails import (
    is_urgent_safety_message,
    sanitize_agent_reply,
    screen_prompt_injection,
)
from app.agents.llm import invoke_structured_with_retries, invoke_text_with_retries
from app.agents.state import (
    AgentIntent,
    AgentState,
    MedicationActionDecision,
    RoutineActionDecision,
    SupervisorDecision,
)
from app.agents.tools.suraksha_tools import (
    CreateRoutineArgs,
    ProposeApprovalArgs,
    tool_complete_routine,
    tool_confirm_medication,
    tool_create_approval_request,
    tool_create_routine,
    tool_get_daily_summary,
    tool_list_medications,
    tool_list_routines,
    tool_record_check_in,
    tool_trigger_safety_alert,
)


def _append_step(
    state: AgentState,
    agent: str,
    action: str,
    status: str = "completed",
    tool: str | None = None,
    detail: str | None = None,
) -> tuple[list[dict[str, Any]], int]:
    next_step_num = state["step_count"] + 1
    steps = list(state["steps"])
    steps.append(
        {
            "step": next_step_num,
            "agent": agent,
            "action": action,
            "tool": tool,
            "status": status,
            "detail": detail,
        }
    )
    return steps, next_step_num


def _heuristic_intent(message: str) -> AgentIntent:
    text = message.lower()
    if is_urgent_safety_message(text) or any(
        w in text for w in ("alert", "hurt", "dizzy", "unwell", "pain", "गिर", "दर्द")
    ):
        return "safety"
    if any(
        w in text
        for w in (
            "summary",
            "summarize",
            "how was my day",
            "report",
            "overview",
            "सारांश",
            "रिपोर्ट",
        )
    ):
        return "daily_summary"
    if any(
        w in text
        for w in ("medicine", "medication", "pill", "tablet", "dose", "दवा", "दवाई", "गोली")
    ):
        return "medication"
    if any(
        w in text for w in ("routine", "walk", "habit", "reminder", "schedule", "दिनचर्या", "टहलने")
    ):
        return "routine"
    if any(w in text for w in ("caregiver", "daughter", "son", "family", "notify", "परिवार")):
        return "caregiver"
    return "companion"


def guardrail_node(state: AgentState) -> dict[str, Any]:
    if state["step_count"] >= state["max_steps"]:
        steps, step_count = _append_step(
            state,
            agent="Guardrail",
            action="Stopped execution at max step limit",
            status="blocked",
        )
        return {
            "guardrail_blocked": True,
            "guardrail_reason": "Maximum agent step limit reached.",
            "final_reply": "I paused here to keep things safe and avoid an infinite loop.",
            "steps": steps,
            "step_count": step_count,
        }

    check = screen_prompt_injection(state["user_message"])
    if not check.allowed:
        steps, step_count = _append_step(
            state,
            agent="Guardrail",
            action="Blocked unsafe input",
            status="blocked",
            detail=check.reason,
        )
        return {
            "guardrail_blocked": True,
            "guardrail_reason": check.reason,
            "final_reply": check.reason or "Request blocked by Suraksha safety guardrails.",
            "steps": steps,
            "step_count": step_count,
        }

    steps, step_count = _append_step(
        state,
        agent="Guardrail",
        action="Validated input & step budget",
        status="completed",
    )
    return {"guardrail_blocked": False, "steps": steps, "step_count": step_count}


def supervisor_node(state: AgentState) -> dict[str, Any]:
    message = state["user_message"]
    if is_urgent_safety_message(message):
        steps, step_count = _append_step(
            state,
            agent="Supervisor",
            action="Deterministic emergency routing -> Safety Agent",
            status="completed",
        )
        return {
            "intent": "safety",
            "selected_agent": "safety_agent",
            "steps": steps,
            "step_count": step_count,
        }

    prompt = (
        "Classify the user's request for Suraksha (an elder-care companion) into exactly one "
        "intent: companion, routine, medication, safety, caregiver, or daily_summary.\n"
        f"User role: {state['user_role']}\n"
        f"Message: {message}"
    )
    decision, tokens, _ = invoke_structured_with_retries(
        SupervisorDecision,
        system_prompt="You are the Suraksha Supervisor router. Return structured JSON only.",
        user_prompt=prompt,
    )
    intent: AgentIntent = decision.intent if decision else _heuristic_intent(message)
    rationale = decision.rationale if decision else "Deterministic intent classification"

    agent_map = {
        "companion": "companion_agent",
        "routine": "routine_agent",
        "medication": "medication_agent",
        "safety": "safety_agent",
        "caregiver": "caregiver_agent",
        "daily_summary": "daily_summary_agent",
    }
    selected = agent_map[intent]
    steps, step_count = _append_step(
        state,
        agent="Supervisor",
        action=f"Routed intent '{intent}' -> {selected}",
        status="completed",
        detail=rationale,
    )
    return {
        "intent": intent,
        "selected_agent": selected,
        "total_tokens": state["total_tokens"] + tokens,
        "steps": steps,
        "step_count": step_count,
    }


def companion_agent_node(state: AgentState, db: Session) -> dict[str, Any]:
    msg = state["user_message"]
    lang = state["language"]
    cards = list(state["cards"])
    steps = list(state["steps"])
    step_count = state["step_count"]

    # Detect gentle wellness mood share -> log check-in
    lower = msg.lower()
    if any(
        word in lower for word in ("feeling great", "feeling good", "feeling okay", "feeling low")
    ):
        mood = (
            "great"
            if "great" in lower
            else "low"
            if "low" in lower
            else "okay"
            if "okay" in lower
            else "good"
        )
        ci = tool_record_check_in(
            db=db,
            actor_user_id=state["user_id"],
            parent_id=state["target_parent_id"],
            mood=mood,
            energy_level=4 if mood in ("great", "good") else 2,
            notes=msg[:250],
        )
        cards.append({"type": "check_in", "title": "Wellness Check-In Recorded", "data": ci})
        steps, step_count = _append_step(
            {**state, "steps": steps, "step_count": step_count},
            agent="Companion Agent",
            action="Recorded wellness check-in",
            tool="record_check_in",
        )

    sys_prompt = (
        f"You are Suraksha, a warm, patient AI companion for an ageing parent. "
        f"Respond in {'Hindi (Devanagari)' if lang == 'hi' else 'clear, friendly English'}. "
        f"Memory summary: {state['memory_summary'] or 'None yet'}. "
        "Keep answers concise, respectful, and easy to read."
    )
    reply, tokens, err = invoke_text_with_retries(sys_prompt, msg, state["history"])
    if not reply:
        reply = (
            "नमस्ते! मैं सुरक्षा हूँ, आपकी सहायता के लिए हमेशा यहाँ हूँ। "
            "आप अपनी दिनचर्या, दवाई या किसी भी मदद के बारे में पूछ सकते हैं।"
            if lang == "hi"
            else (
                "Hello! I am Suraksha, here with you. You can ask me about today's routines, "
                "your medications, a daily summary, or message your caregiver anytime."
            )
        )

    steps, step_count = _append_step(
        {**state, "steps": steps, "step_count": step_count},
        agent="Companion Agent",
        action="Generated supportive response",
        status="completed",
    )
    return {
        "final_reply": sanitize_agent_reply(reply, msg, lang),
        "cards": cards,
        "steps": steps,
        "step_count": step_count,
        "total_tokens": state["total_tokens"] + tokens,
        "error": err,
    }


def routine_agent_node(state: AgentState, db: Session) -> dict[str, Any]:
    msg = state["user_message"]
    lang = state["language"]
    lower = msg.lower()
    cards = list(state["cards"])
    steps = list(state["steps"])
    step_count = state["step_count"]
    approval_req = state["approval_request"]

    decision, tokens, _ = invoke_structured_with_retries(
        RoutineActionDecision,
        system_prompt=(
            "Decide routine action: list, create, complete, or propose_delete. "
            "Use propose_delete whenever user asks to delete/remove a routine."
        ),
        user_prompt=msg,
    )

    if decision:
        action = decision.action
        title_hint = decision.title
        sched_time = decision.scheduled_time or "18:00"
        freq = decision.frequency
    else:
        if any(w in lower for w in ("delete", "remove", "cancel", "हटा")):
            action = "propose_delete"
        elif any(w in lower for w in ("done", "completed", "finished", "पूरा")):
            action = "complete"
        elif any(w in lower for w in ("add", "create", "new", "remind me to", "जोड़")):
            action = "create"
        else:
            action = "list"
        time_match = re.search(r"(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)", lower)
        sched_time = time_match.group(1) if time_match else "18:00"
        title_hint = msg.strip()[:80]
        freq = "daily"

    if action == "propose_delete":
        routines = tool_list_routines(db, state["target_parent_id"])
        target = routines[0] if routines else None
        if not target:
            reply = "You don't have any active routines to remove right now."
        else:
            approval_req = tool_create_approval_request(
                db=db,
                parent_id=state["target_parent_id"],
                conversation_id=state["conversation_id"],
                args=ProposeApprovalArgs(
                    action_type="delete_routine",
                    summary=f"Deactivate routine '{target['title']}' ({target['scheduled_time']})",
                    payload={"routine_id": target["id"], "title": target["title"]},
                ),
            )
            steps, step_count = _append_step(
                {**state, "steps": steps, "step_count": step_count},
                agent="Routine Agent",
                action="Requested HITL approval before deleting routine",
                status="awaiting_approval",
                tool="request_hitl_approval",
            )
            reply = (
                f"Deleting routine '{target['title']}' requires your confirmation. "
                "Please approve or cancel using the confirmation card below."
            )
    elif action == "create":
        clean_title = (
            re.sub(
                r"^(add|create|schedule|remind me to)\s+(a\s+)?",
                "",
                (title_hint or "Daily Wellness Routine"),
                flags=re.IGNORECASE,
            ).strip()
            or "Daily Wellness Routine"
        )
        created = tool_create_routine(
            db=db,
            actor_user_id=state["user_id"],
            parent_id=state["target_parent_id"],
            args=CreateRoutineArgs(
                title=clean_title[:120],
                scheduled_time=sched_time[:20],
                frequency=freq,
            ),
        )
        cards.append({"type": "routine", "title": "Routine Added", "data": created})
        steps, step_count = _append_step(
            {**state, "steps": steps, "step_count": step_count},
            agent="Routine Agent",
            action=f"Created routine '{created['title']}'",
            tool="create_routine",
        )
        reply = (
            f"मैंने '{created['title']}' ({created['scheduled_time']}) आपकी दिनचर्या में जोड़ दिया है।"
            if lang == "hi"
            else (
                f"I have added '{created['title']}' at {created['scheduled_time']} "
                "to your routines."
            )
        )
    elif action == "complete":
        completed = tool_complete_routine(
            db=db,
            actor_user_id=state["user_id"],
            parent_id=state["target_parent_id"],
            routine_title_hint=title_hint,
        )
        if completed:
            cards.append({"type": "routine", "title": "Routine Completed", "data": completed})
            steps, step_count = _append_step(
                {**state, "steps": steps, "step_count": step_count},
                agent="Routine Agent",
                action=f"Marked '{completed['title']}' complete",
                tool="complete_routine",
            )
            reply = f"Great job! I marked '{completed['title']}' as completed for today."
        else:
            reply = "You have no active routines yet. Tell me one you would like to add!"
    else:
        routines = tool_list_routines(db, state["target_parent_id"])
        cards.append({"type": "routine", "title": "Today's Routines", "data": {"items": routines}})
        steps, step_count = _append_step(
            {**state, "steps": steps, "step_count": step_count},
            agent="Routine Agent",
            action=f"Listed {len(routines)} routines",
            tool="list_routines",
        )
        if routines:
            lines = ", ".join(
                f"{r['title']} ({r['scheduled_time']} - "
                f"{'Done' if r['completed_today'] else 'Pending'})"
                for r in routines[:5]
            )
            reply = f"Here are your routines for today: {lines}."
        else:
            reply = "You don't have any routines scheduled yet. Would you like me to add one?"

    return {
        "final_reply": sanitize_agent_reply(reply, msg, lang),
        "cards": cards,
        "steps": steps,
        "step_count": step_count,
        "approval_request": approval_req,
        "total_tokens": state["total_tokens"] + tokens,
    }


def medication_agent_node(state: AgentState, db: Session) -> dict[str, Any]:
    msg = state["user_message"]
    lang = state["language"]
    lower = msg.lower()
    cards = list(state["cards"])
    steps = list(state["steps"])
    step_count = state["step_count"]
    approval_req = state["approval_request"]

    decision, tokens, _ = invoke_structured_with_retries(
        MedicationActionDecision,
        system_prompt=(
            "Decide medication action: list, confirm_taken, remind, or propose_update. "
            "Only use confirm_taken when the user explicitly states they already took a medicine."
        ),
        user_prompt=msg,
    )

    if decision:
        action = decision.action
        med_hint = decision.medication_name
        new_time = decision.schedule_time
        new_dosage = decision.dosage
    else:
        if any(w in lower for w in ("change", "update", "modify", "बदल")):
            action = "propose_update"
        elif any(w in lower for w in ("took", "taken", "had my", "finished", "ले ली", "खा ली")):
            action = "confirm_taken"
        else:
            action = "list"
        med_hint = None
        new_time = None
        new_dosage = None

    if action == "confirm_taken":
        confirmed = tool_confirm_medication(
            db=db,
            actor_user_id=state["user_id"],
            parent_id=state["target_parent_id"],
            med_name_hint=med_hint,
        )
        if confirmed:
            cards.append(
                {
                    "type": "medication",
                    "title": "Confirmed Medication Completion",
                    "data": confirmed,
                }
            )
            steps, step_count = _append_step(
                {**state, "steps": steps, "step_count": step_count},
                agent="Medication Agent",
                action=f"Recorded user-confirmed intake for {confirmed['name']}",
                tool="confirm_medication",
            )
            reply = (
                f"धन्यवाद! मैंने '{confirmed['name']}' को आज ली गई दवाई के रूप में दर्ज कर लिया है।"
                if lang == "hi"
                else (
                    f"Recorded your confirmation: '{confirmed['name']}' ({confirmed['dosage']}) "
                    "is now marked as taken today."
                )
            )
        else:
            reply = "No active medication schedule was found to confirm."
    elif action == "propose_update":
        meds = tool_list_medications(db, state["target_parent_id"])
        target = meds[0] if meds else None
        if not target:
            reply = "No active medication schedule found to update."
        else:
            approval_req = tool_create_approval_request(
                db=db,
                parent_id=state["target_parent_id"],
                conversation_id=state["conversation_id"],
                args=ProposeApprovalArgs(
                    action_type="update_medication",
                    summary=f"Modify medication schedule for '{target['name']}'",
                    payload={
                        "medication_id": target["id"],
                        "schedule_time": new_time or target["schedule_time"],
                        "dosage": new_dosage or target["dosage"],
                    },
                ),
            )
            steps, step_count = _append_step(
                {**state, "steps": steps, "step_count": step_count},
                agent="Medication Agent",
                action="Requested HITL approval for medication schedule edit",
                status="awaiting_approval",
                tool="request_hitl_approval",
            )
            reply = (
                f"Changing medication '{target['name']}' requires explicit approval. "
                "Please review and approve the request card below."
            )
    else:
        meds = tool_list_medications(db, state["target_parent_id"])
        cards.append(
            {"type": "medication", "title": "Medication Schedule", "data": {"items": meds}}
        )
        steps, step_count = _append_step(
            {**state, "steps": steps, "step_count": step_count},
            agent="Medication Agent",
            action=f"Retrieved {len(meds)} medication schedules",
            tool="list_medications",
        )
        if meds:
            items = ", ".join(
                f"{m['name']} ({m['dosage']} at {m['schedule_time']} — "
                f"{'Confirmed taken' if m['confirmed_today'] else 'Awaiting confirmation'})"
                for m in meds[:5]
            )
            reply = f"Your scheduled medications: {items}."
        else:
            reply = "You have no active medications scheduled in Suraksha yet."

    return {
        "final_reply": sanitize_agent_reply(reply, msg, lang),
        "cards": cards,
        "steps": steps,
        "step_count": step_count,
        "approval_request": approval_req,
        "total_tokens": state["total_tokens"] + tokens,
    }


def safety_agent_node(state: AgentState, db: Session) -> dict[str, Any]:
    msg = state["user_message"]
    lang = state["language"]
    cards = list(state["cards"])

    alert = tool_trigger_safety_alert(
        db=db,
        actor_user_id=state["user_id"],
        parent_id=state["target_parent_id"],
        message=f"Assistant safety alert: {msg[:300]}",
        severity="critical" if is_urgent_safety_message(msg) else "high",
    )
    cards.append({"type": "alert", "title": "Safety Alert Escalated", "data": alert})
    steps, step_count = _append_step(
        state,
        agent="Safety Agent",
        action="Triggered deterministic backend SOS alert",
        status="completed",
        tool="create_safety_alert",
        detail=f"Escalation Level {alert['escalation_level']} · {alert['notification_status']}",
    )

    reply = (
        "मैंने तुरंत सुरक्षा अलर्ट दर्ज कर दिया है और आपके केयरगिवर को सूचित कर दिया गया है। "
        "यदि यह चिकित्सा आपात स्थिति है, तो कृपया तुरंत स्थानीय आपातकालीन सेवाओं को कॉल करें।"
        if lang == "hi"
        else (
            "I have immediately recorded a safety alert "
            f"(Escalation Level {alert['escalation_level']}). "
            f"Status: {alert['notification_status']}. "
            "If this is a medical emergency, please contact local emergency services directly."
        )
    )
    return {
        "final_reply": sanitize_agent_reply(reply, msg, lang),
        "cards": cards,
        "steps": steps,
        "step_count": step_count,
    }


def caregiver_agent_node(state: AgentState, db: Session) -> dict[str, Any]:
    msg = state["user_message"]
    lang = state["language"]
    cards = list(state["cards"])
    steps = list(state["steps"])
    step_count = state["step_count"]
    approval_req = state["approval_request"]

    if state["user_role"] == "parent" and any(
        w in msg.lower() for w in ("notify", "message", "tell", "send", "बता", "सूचित")
    ):
        approval_req = tool_create_approval_request(
            db=db,
            parent_id=state["target_parent_id"],
            conversation_id=state["conversation_id"],
            args=ProposeApprovalArgs(
                action_type="notify_caregiver",
                summary=f"Send caregiver update: {msg[:180]}",
                payload={"severity": "low", "message": msg[:300]},
            ),
        )
        steps, step_count = _append_step(
            {**state, "steps": steps, "step_count": step_count},
            agent="Caregiver Agent",
            action="Prepared caregiver notification for user confirmation",
            status="awaiting_approval",
            tool="request_hitl_approval",
        )
        reply = (
            "Please confirm if you want me to send this caregiver update using the "
            "approval card below."
        )
    else:
        summary = tool_get_daily_summary(db, state["target_parent_id"])
        cards.append({"type": "summary", "title": "Caregiver Activity Update", "data": summary})
        steps, step_count = _append_step(
            {**state, "steps": steps, "step_count": step_count},
            agent="Caregiver Agent",
            action="Prepared parent activity overview",
            tool="get_daily_summary",
        )
        reply = summary["narrative_summary"]

    return {
        "final_reply": sanitize_agent_reply(reply, msg, lang),
        "cards": cards,
        "steps": steps,
        "step_count": step_count,
        "approval_request": approval_req,
    }


def daily_summary_agent_node(state: AgentState, db: Session) -> dict[str, Any]:
    lang = state["language"]
    summary = tool_get_daily_summary(db, state["target_parent_id"])
    cards = list(state["cards"])
    cards.append({"type": "summary", "title": "Daily Wellness Summary", "data": summary})

    steps, step_count = _append_step(
        state,
        agent="Daily Summary Agent",
        action="Aggregated routines, confirmed medications, check-ins, and alerts",
        tool="get_daily_summary",
    )

    reply, tokens, _ = invoke_text_with_retries(
        system_prompt=(
            "Summarize this parent daily wellness data warmly in "
            f"{'Hindi' if lang == 'hi' else 'clear English'} without inventing any numbers:\n"
            f"{summary}"
        ),
        user_prompt=state["user_message"],
    )
    if not reply:
        reply = summary["narrative_summary"]

    return {
        "final_reply": sanitize_agent_reply(reply, state["user_message"], lang),
        "cards": cards,
        "steps": steps,
        "step_count": step_count,
        "total_tokens": state["total_tokens"] + tokens,
    }
