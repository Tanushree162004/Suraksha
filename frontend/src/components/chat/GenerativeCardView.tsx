import { AlertTriangle, CalendarClock, HeartPulse, Pill, Sparkles } from "lucide-react";
import { Badge } from "@/components/common/Badge";
import type { ChatCardPayload } from "@/types";

export function GenerativeCardView({ card }: { card: ChatCardPayload }) {
  const data = card.data || {};

  if (card.type === "routine") {
    const items = Array.isArray(data.items) ? (data.items as Array<Record<string, unknown>>) : null;
    return (
      <div className="rounded-xl border border-border bg-card p-3.5 text-foreground space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
          <CalendarClock className="h-4 w-4" />
          <span>{card.title}</span>
        </div>
        {items ? (
          <div className="space-y-1.5">
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">No active routines scheduled.</p>
            ) : (
              items.slice(0, 5).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-sm">
                  <span className="font-medium">{String(item.title || "Routine")}</span>
                  <Badge variant={item.completed_today ? "success" : "muted"}>
                    {String(item.scheduled_time || "")} · {item.completed_today ? "Done" : "Pending"}
                  </Badge>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{String(data.title || "Routine")}</span>
            <Badge variant="success">
              {data.completed_today ? "Completed Today" : String(data.scheduled_time || "Scheduled")}
            </Badge>
          </div>
        )}
      </div>
    );
  }

  if (card.type === "medication") {
    const items = Array.isArray(data.items) ? (data.items as Array<Record<string, unknown>>) : null;
    return (
      <div className="rounded-xl border border-border bg-card p-3.5 text-foreground space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
          <Pill className="h-4 w-4" />
          <span>{card.title}</span>
        </div>
        {items ? (
          <div className="space-y-1.5">
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">No medications scheduled.</p>
            ) : (
              items.slice(0, 5).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-sm">
                  <span>
                    <strong>{String(item.name || "")}</strong> ({String(item.dosage || "")})
                  </span>
                  <Badge variant={item.confirmed_today ? "success" : "warning"}>
                    {item.confirmed_today ? "Confirmed Taken" : String(item.schedule_time || "Pending")}
                  </Badge>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between text-sm">
            <span>
              <strong>{String(data.name || "Medication")}</strong> ({String(data.dosage || "")})
            </span>
            <Badge variant="success">Confirmed Taken</Badge>
          </div>
        )}
      </div>
    );
  }

  if (card.type === "alert") {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-3.5 text-red-950 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase">
            <AlertTriangle className="h-4 w-4 text-red-700" />
            {card.title}
          </span>
          <Badge variant="danger">Level {String(data.escalation_level || 1)}</Badge>
        </div>
        <p className="text-xs text-red-900">Channel: {String(data.notification_status || "logged")}</p>
      </div>
    );
  }

  if (card.type === "check_in") {
    return (
      <div className="rounded-xl border border-border bg-card p-3.5 text-foreground flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <HeartPulse className="h-4 w-4 text-primary" />
          {card.title}
        </span>
        <Badge variant="success">
          Mood: {String(data.mood || "good")} · Energy {String(data.energy_level || 3)}/5
        </Badge>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-3.5 text-foreground space-y-2">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
        <Sparkles className="h-4 w-4" />
        <span>{card.title}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-muted p-2">
          Routines: <strong>{String(data.routines_completed ?? 0)}/{String(data.routines_total ?? 0)}</strong>
        </div>
        <div className="rounded-lg bg-muted p-2">
          Confirmed Meds:{" "}
          <strong>{String(data.medications_confirmed ?? 0)}/{String(data.medications_total ?? 0)}</strong>
        </div>
      </div>
      {typeof data.narrative_summary === "string" && (
        <p className="text-xs text-muted-foreground leading-relaxed">{data.narrative_summary}</p>
      )}
    </div>
  );
}
