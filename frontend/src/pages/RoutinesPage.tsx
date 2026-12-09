import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/common/Card";
import { Input, Label, Select } from "@/components/common/FormControls";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "@/components/common/States";
import { apiFetch } from "@/services/api";
import type { Routine } from "@/types";

export function RoutinesPage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [scheduledTime, setScheduledTime] = useState("08:00");
  const [frequency, setFrequency] = useState("daily");
  const [description, setDescription] = useState("");

  const routinesQuery = useQuery({
    queryKey: ["routines"],
    queryFn: () => apiFetch<Routine[]>("/routines"),
    retry: false,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch<Routine>("/routines", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          scheduled_time: scheduledTime,
          frequency,
          description: description.trim() || null,
        }),
      }),
    onSuccess: () => {
      setTitle("");
      setDescription("");
      void queryClient.invalidateQueries({ queryKey: ["routines"] });
    },
  });

  const completeMutation = useMutation({
    mutationFn: (id: string) => apiFetch<Routine>(`/routines/${id}/complete`, { method: "POST" }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["routines"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/routines/${id}`, { method: "DELETE" }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["routines"] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Routines"
        description="Manage walks, hydration, meals, and daily wellness habits."
      />

      {routinesQuery.error && (
        <ErrorState
          title="Could not load routines"
          message={routinesQuery.error instanceof Error ? routinesQuery.error.message : "Backend unavailable."}
          onRetry={() => void routinesQuery.refetch()}
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Add New Routine</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (title.trim()) createMutation.mutate();
            }}
            className="grid gap-4 sm:grid-cols-4 items-end"
          >
            <div className="sm:col-span-2">
              <Label htmlFor="routine-title">Activity Name</Label>
              <Input
                id="routine-title"
                required
                placeholder="e.g., Morning walk & stretching"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="routine-time">Time</Label>
              <Input
                id="routine-time"
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="routine-freq">Frequency</Label>
              <Select
                id="routine-freq"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
              >
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays</option>
                <option value="weekly">Weekly</option>
              </Select>
            </div>
            <div className="sm:col-span-3">
              <Label htmlFor="routine-desc">Notes (Optional)</Label>
              <Input
                id="routine-desc"
                placeholder="Helpful reminder note"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <Button type="submit" size="lg" loading={createMutation.isPending}>
              <Plus className="h-4 w-4" />
              Add Routine
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {routinesQuery.isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : routinesQuery.data && routinesQuery.data.length > 0 ? (
          routinesQuery.data.map((routine) => (
            <Card key={routine.id}>
              <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-lg font-semibold text-foreground">{routine.title}</h4>
                    <Badge variant={routine.completed_today ? "success" : "muted"}>
                      {routine.completed_today ? "Completed Today" : routine.frequency}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Scheduled at {routine.scheduled_time}
                    {routine.description ? ` · ${routine.description}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!routine.completed_today && (
                    <Button
                      size="sm"
                      onClick={() => completeMutation.mutate(routine.id)}
                      loading={completeMutation.isPending}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Mark Complete
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteMutation.mutate(routine.id)}
                    aria-label={`Delete ${routine.title}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <EmptyState
            title="No routines scheduled yet"
            description="Create your first daily routine above or ask the AI Companion to add one for you."
          />
        )}
      </div>
    </div>
  );
}
