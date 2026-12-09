import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HeartPulse } from "lucide-react";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common/Card";
import { Input, Label, Select, Textarea } from "@/components/common/FormControls";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "@/components/common/States";
import { apiFetch } from "@/services/api";
import type { CheckIn } from "@/types";

export function CheckInsPage() {
  const queryClient = useQueryClient();
  const [mood, setMood] = useState<CheckIn["mood"]>("good");
  const [energyLevel, setEnergyLevel] = useState(4);
  const [notes, setNotes] = useState("");

  const checkInsQuery = useQuery({
    queryKey: ["check-ins"],
    queryFn: () => apiFetch<CheckIn[]>("/check-ins"),
    retry: false,
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      apiFetch<CheckIn>("/check-ins", {
        method: "POST",
        body: JSON.stringify({
          mood,
          energy_level: energyLevel,
          notes: notes.trim() || null,
        }),
      }),
    onSuccess: () => {
      setNotes("");
      void queryClient.invalidateQueries({ queryKey: ["check-ins"] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Wellness Check-Ins"
        description="Share how you are feeling today so your caregivers stay gently informed."
      />

      {checkInsQuery.error && (
        <ErrorState
          title="Could not load check-in history"
          message={checkInsQuery.error instanceof Error ? checkInsQuery.error.message : "Backend unavailable."}
          onRetry={() => void checkInsQuery.refetch()}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HeartPulse className="h-5 w-5 text-primary" />
              Record Today&apos;s Check-In
            </CardTitle>
            <CardDescription>Takes less than 15 seconds.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <Label htmlFor="mood">How are you feeling?</Label>
                <Select
                  id="mood"
                  value={mood}
                  onChange={(e) => setMood(e.target.value as CheckIn["mood"])}
                >
                  <option value="great">Great</option>
                  <option value="good">Good</option>
                  <option value="okay">Okay</option>
                  <option value="low">Low</option>
                  <option value="unwell">Unwell (Alerts Caregiver)</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="energy">Energy Level (1 to 5)</Label>
                <Input
                  id="energy"
                  type="number"
                  min={1}
                  max={5}
                  value={energyLevel}
                  onChange={(e) => setEnergyLevel(Number(e.target.value))}
                />
              </div>
              <div>
                <Label htmlFor="checkin-notes">Notes (Optional)</Label>
                <Textarea
                  id="checkin-notes"
                  placeholder="Slept well, went for a morning walk..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
              <Button type="submit" size="lg" className="w-full" loading={submitMutation.isPending}>
                Save Check-In
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Check-In History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {checkInsQuery.isLoading ? (
              <Skeleton className="h-28 w-full" />
            ) : checkInsQuery.data && checkInsQuery.data.length > 0 ? (
              checkInsQuery.data.map((entry) => (
                <div key={entry.id} className="rounded-xl border border-border p-4 space-y-1">
                  <div className="flex items-center justify-between">
                    <Badge variant={entry.mood === "unwell" ? "danger" : entry.mood === "low" ? "warning" : "success"}>
                      Mood: {entry.mood} · Energy {entry.energy_level}/5
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(entry.created_at).toLocaleString()}
                    </span>
                  </div>
                  {entry.notes && <p className="text-sm text-foreground pt-1">{entry.notes}</p>}
                </div>
              ))
            ) : (
              <EmptyState
                title="No check-ins recorded yet"
                description="Use the form on the left to log your first wellness check-in."
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
