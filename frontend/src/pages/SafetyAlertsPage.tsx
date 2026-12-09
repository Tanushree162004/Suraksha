import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, PhoneCall, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common/Card";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Input, Label } from "@/components/common/FormControls";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, ErrorState, SafetyNoticeBanner, Skeleton } from "@/components/common/States";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/services/api";
import type { SafetyAlert } from "@/types";

export function SafetyAlertsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [sosOpen, setSosOpen] = useState(false);
  const [sosMessage, setSosMessage] = useState("I need assistance right now.");

  const alertsQuery = useQuery({
    queryKey: ["alerts"],
    queryFn: () => apiFetch<SafetyAlert[]>("/alerts"),
    retry: false,
  });

  const sosMutation = useMutation({
    mutationFn: () =>
      apiFetch<SafetyAlert>("/alerts/sos", {
        method: "POST",
        body: JSON.stringify({ message: sosMessage.trim() || "SOS assistance requested" }),
      }),
    onSuccess: () => {
      setSosOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["alerts"] });
    },
  });

  const resolveMutation = useMutation({
    mutationFn: (id: string) => apiFetch<SafetyAlert>(`/alerts/${id}/resolve`, { method: "POST" }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["alerts"] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Safety & SOS Assistance"
        description="Deterministic caregiver escalation and alert history."
      />

      <SafetyNoticeBanner />

      {alertsQuery.error && (
        <ErrorState
          title="Could not load safety alerts"
          message={alertsQuery.error instanceof Error ? alertsQuery.error.message : "Backend unavailable."}
          onRetry={() => void alertsQuery.refetch()}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-red-200 bg-red-50/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-800">
              <ShieldAlert className="h-6 w-6" />
              Trigger SOS Caregiver Alert
            </CardTitle>
            <CardDescription>
              Records a deterministic high-priority safety alert and escalates to your linked caregivers.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="sos-note">Optional Note</Label>
              <Input
                id="sos-note"
                value={sosMessage}
                onChange={(e) => setSosMessage(e.target.value)}
              />
            </div>
            <Button
              variant="danger"
              size="xl"
              className="w-full"
              onClick={() => setSosOpen(true)}
            >
              <AlertTriangle className="h-5 w-5" />
              Send SOS Alert Now
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PhoneCall className="h-5 w-5 text-primary" />
              Emergency Contact On File
            </CardTitle>
            <CardDescription>Update your personal emergency contact on your Profile page.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-base font-semibold text-foreground">
              {user?.emergency_contact_name || "No emergency contact set yet"}
            </p>
            <p className="text-base text-muted-foreground">
              {user?.emergency_contact_phone || "Add an emergency phone number in Profile"}
            </p>
            <p className="pt-2 text-xs text-muted-foreground">
              External SMS/Email delivery status is surfaced per alert below when configured.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Alert History</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {alertsQuery.isLoading ? (
            <Skeleton className="h-28 w-full" />
          ) : alertsQuery.data && alertsQuery.data.length > 0 ? (
            alertsQuery.data.map((alert) => (
              <div key={alert.id} className="rounded-xl border border-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={alert.severity === "critical" || alert.severity === "high" ? "danger" : "warning"}>
                      {alert.severity.toUpperCase()} · Level {alert.escalation_level}
                    </Badge>
                    <Badge variant={alert.status === "resolved" ? "success" : "default"}>{alert.status}</Badge>
                  </div>
                  <p className="font-medium text-foreground">{alert.message}</p>
                  <p className="text-xs text-muted-foreground">
                    Notification: {alert.notification_status} · {new Date(alert.created_at).toLocaleString()}
                  </p>
                </div>
                {alert.status !== "resolved" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => resolveMutation.mutate(alert.id)}
                    loading={resolveMutation.isPending}
                  >
                    Mark Resolved
                  </Button>
                )}
              </div>
            ))
          ) : (
            <EmptyState
              title="No safety alerts recorded"
              description="Any SOS triggers or wellness escalations will be logged here."
            />
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={sosOpen}
        onOpenChange={setSosOpen}
        title="Confirm SOS Alert"
        description="This will immediately create a high-priority safety alert and notify your linked caregivers."
        confirmLabel="Yes, Send SOS Alert"
        variant="danger"
        loading={sosMutation.isPending}
        onConfirm={() => sosMutation.mutate()}
      />
    </div>
  );
}
