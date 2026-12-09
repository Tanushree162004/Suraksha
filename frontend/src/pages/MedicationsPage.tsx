import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Pill, Plus } from "lucide-react";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common/Card";
import { Input, Label } from "@/components/common/FormControls";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "@/components/common/States";
import { apiFetch } from "@/services/api";
import type { Medication, MedicationLog } from "@/types";

export function MedicationsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [scheduleTime, setScheduleTime] = useState("09:00");
  const [instructions, setInstructions] = useState("");

  const medsQuery = useQuery({
    queryKey: ["medications"],
    queryFn: () => apiFetch<Medication[]>("/medications"),
    retry: false,
  });

  const logsQuery = useQuery({
    queryKey: ["medication-logs"],
    queryFn: () => apiFetch<MedicationLog[]>("/medications/logs"),
    retry: false,
  });

  const addMutation = useMutation({
    mutationFn: () =>
      apiFetch<Medication>("/medications", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          dosage: dosage.trim(),
          schedule_time: scheduleTime,
          instructions: instructions.trim() || null,
        }),
      }),
    onSuccess: () => {
      setName("");
      setDosage("");
      setInstructions("");
      void queryClient.invalidateQueries({ queryKey: ["medications"] });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (medId: string) =>
      apiFetch<MedicationLog>(`/medications/${medId}/confirm`, {
        method: "POST",
        body: JSON.stringify({ status: "confirmed_taken" }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["medications"] });
      void queryClient.invalidateQueries({ queryKey: ["medication-logs"] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medication Schedule & Confirmations"
        description="Scheduled reminders are tracked separately from user-confirmed completion logs."
      />

      {medsQuery.error && (
        <ErrorState
          title="Could not load medications"
          message={medsQuery.error instanceof Error ? medsQuery.error.message : "Backend unavailable."}
          onRetry={() => void medsQuery.refetch()}
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Add Medication Schedule</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim() && dosage.trim()) addMutation.mutate();
            }}
            className="grid gap-4 sm:grid-cols-4 items-end"
          >
            <div>
              <Label htmlFor="med-name">Medicine Name</Label>
              <Input
                id="med-name"
                required
                placeholder="e.g., Vitamin D3"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="med-dosage">Dosage</Label>
              <Input
                id="med-dosage"
                required
                placeholder="e.g., 1 tablet"
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="med-time">Reminder Time</Label>
              <Input
                id="med-time"
                type="time"
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
              />
            </div>
            <Button type="submit" size="lg" loading={addMutation.isPending}>
              <Plus className="h-4 w-4" />
              Add Schedule
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Pill className="h-5 w-5 text-primary" />
              Scheduled Medications
            </CardTitle>
            <CardDescription>Tap &ldquo;Confirm Taken&rdquo; only after you have taken your dose.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {medsQuery.isLoading ? (
              <Skeleton className="h-28 w-full" />
            ) : medsQuery.data && medsQuery.data.length > 0 ? (
              medsQuery.data.map((med) => (
                <div key={med.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-4">
                  <div>
                    <p className="font-semibold text-foreground">
                      {med.name} · {med.dosage}
                    </p>
                    <p className="text-sm text-muted-foreground">Time: {med.schedule_time}</p>
                  </div>
                  {med.confirmed_today ? (
                    <Badge variant="success">Confirmed Taken</Badge>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => confirmMutation.mutate(med.id)}
                      loading={confirmMutation.isPending}
                    >
                      <Check className="h-4 w-4" />
                      Confirm Taken
                    </Button>
                  )}
                </div>
              ))
            ) : (
              <EmptyState
                title="No medication schedules"
                description="Add a medication schedule to start tracking reminders and confirmed completions."
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Confirmation &amp; Reminder Audit Log</CardTitle>
            <CardDescription>Distinguishes system reminders from confirmed completion.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {logsQuery.isLoading ? (
              <Skeleton className="h-28 w-full" />
            ) : logsQuery.data && logsQuery.data.length > 0 ? (
              logsQuery.data.map((log) => (
                <div key={log.id} className="flex items-center justify-between rounded-xl border border-border p-3.5">
                  <div>
                    <p className="font-medium text-foreground">{log.medication_name || log.medication_id}</p>
                    <p className="text-xs text-muted-foreground">{new Date(log.logged_at).toLocaleString()}</p>
                  </div>
                  <Badge variant={log.status === "confirmed_taken" ? "success" : "warning"}>
                    {log.status === "confirmed_taken" ? "Confirmed Taken" : log.status}
                  </Badge>
                </div>
              ))
            ) : (
              <EmptyState
                title="No medication logs yet"
                description="Confirmed doses and reminder events will appear here."
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
