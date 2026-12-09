import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Check, ShieldCheck, Users, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common/Card";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, ErrorState, SafetyNoticeBanner, Skeleton } from "@/components/common/States";
import { apiFetch } from "@/services/api";
import type { ApprovalRequest, CaregiverLink, DailySummary, SafetyAlert } from "@/types";

export function CaregiverDashboardPage() {
  const queryClient = useQueryClient();

  const linksQuery = useQuery({
    queryKey: ["caregivers"],
    queryFn: () => apiFetch<CaregiverLink[]>("/caregivers"),
    retry: false,
  });

  const alertsQuery = useQuery({
    queryKey: ["alerts"],
    queryFn: () => apiFetch<SafetyAlert[]>("/alerts"),
    retry: false,
  });

  const approvalsQuery = useQuery({
    queryKey: ["approvals"],
    queryFn: () => apiFetch<ApprovalRequest[]>("/approvals"),
    retry: false,
  });

  const summaryQuery = useQuery({
    queryKey: ["daily-summary", "caregiver"],
    queryFn: () => apiFetch<DailySummary>("/summaries/today"),
    retry: false,
  });

  const decisionMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: "approve" | "reject" }) =>
      apiFetch<ApprovalRequest>(`/approvals/${id}/${decision}`, { method: "POST" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["approvals"] });
    },
  });

  const ackMutation = useMutation({
    mutationFn: (alertId: string) =>
      apiFetch<SafetyAlert>(`/alerts/${alertId}/acknowledge`, { method: "POST" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["alerts"] });
      void queryClient.invalidateQueries({ queryKey: ["alerts-nav-count"] });
    },
  });

  const chartData = summaryQuery.data
    ? [
        {
          name: "Routines",
          Completed: summaryQuery.data.routines_completed,
          Total: summaryQuery.data.routines_total,
        },
        {
          name: "Medications",
          Completed: summaryQuery.data.medications_confirmed,
          Total: summaryQuery.data.medications_total,
        },
      ]
    : [];

  const activeError = linksQuery.error || alertsQuery.error || approvalsQuery.error;
  const pendingCount = (approvalsQuery.data || []).filter((a) => a.status === "pending").length;
  const openAlerts = (alertsQuery.data || []).filter((a) => a.status === "open").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Family Oversight"
        title="Caregiver Oversight Hub"
        description="Monitor linked parent wellness, respond to safety alerts, and review AI approval requests."
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge variant={openAlerts > 0 ? "danger" : "success"}>
              {openAlerts} Open Alert{openAlerts === 1 ? "" : "s"}
            </Badge>
            <Badge variant={pendingCount > 0 ? "warning" : "default"}>
              {pendingCount} Pending Approval{pendingCount === 1 ? "" : "s"}
            </Badge>
          </div>
        }
      />

      <SafetyNoticeBanner compact />

      {activeError && (
        <ErrorState
          title="Unable to sync caregiver oversight data"
          message={activeError instanceof Error ? activeError.message : "Backend unavailable."}
          onRetry={() => {
            void linksQuery.refetch();
            void alertsQuery.refetch();
            void approvalsQuery.refetch();
            void summaryQuery.refetch();
          }}
        />
      )}

      {/* Linked Parents + Chart */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Linked Parents
            </CardTitle>
            <CardDescription>Active care relationships authorized by the parent.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {linksQuery.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : linksQuery.data && linksQuery.data.length > 0 ? (
              linksQuery.data.map((link) => (
                <div
                  key={link.id}
                  className="flex items-center justify-between rounded-2xl border border-border bg-background/60 p-4"
                >
                  <div>
                    <p className="font-semibold text-foreground">{link.parent_name || "Parent Account"}</p>
                    <p className="text-sm text-muted-foreground">Relationship: {link.relationship_label}</p>
                  </div>
                  <Badge variant={link.status === "active" ? "success" : "warning"}>{link.status}</Badge>
                </div>
              ))
            ) : (
              <EmptyState
                title="No linked parents yet"
                description="Ask your parent to share an invite code from their Caregivers screen, then accept it in Linked Parents."
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s Adherence Overview</CardTitle>
            <CardDescription>Completed routines &amp; confirmed medications vs. scheduled total.</CardDescription>
          </CardHeader>
          <CardContent className="h-56">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={8}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DED2" />
                  <XAxis dataKey="name" tick={{ fill: "#3A5452", fontSize: 13 }} />
                  <YAxis allowDecimals={false} tick={{ fill: "#3A5452", fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      borderColor: "#E5DED2",
                      backgroundColor: "#FFFFFF",
                    }}
                  />
                  <Bar dataKey="Completed" fill="#0F4C4C" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="Total" fill="#D5CEC0" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                No adherence metrics loaded yet.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Pending HITL Approvals + Safety Alerts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Human-in-the-Loop Approvals
            </CardTitle>
            <CardDescription>Consequential AI agent requests waiting for explicit confirmation.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {approvalsQuery.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : approvalsQuery.data && approvalsQuery.data.length > 0 ? (
              approvalsQuery.data.map((req) => (
                <div key={req.id} className="rounded-2xl border border-border bg-background/60 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-foreground">{req.summary}</p>
                      <p className="text-xs font-mono text-muted-foreground mt-0.5">
                        Action: {req.action_type}
                      </p>
                    </div>
                    <Badge
                      variant={
                        req.status === "pending"
                          ? "warning"
                          : req.status === "approved"
                            ? "success"
                            : "danger"
                      }
                    >
                      {req.status}
                    </Badge>
                  </div>
                  {req.status === "pending" && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        loading={decisionMutation.isPending}
                        onClick={() => decisionMutation.mutate({ id: req.id, decision: "approve" })}
                      >
                        <Check className="h-4 w-4" />
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        loading={decisionMutation.isPending}
                        onClick={() => decisionMutation.mutate({ id: req.id, decision: "reject" })}
                      >
                        <X className="h-4 w-4" />
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <EmptyState
                title="No pending approvals"
                description="When the AI assistant proposes a schedule change or escalation, it appears here for review."
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Safety Alerts
            </CardTitle>
            <CardDescription>Deterministic SOS alerts and escalation notifications.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {alertsQuery.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : alertsQuery.data && alertsQuery.data.length > 0 ? (
              alertsQuery.data.map((alert) => (
                <div key={alert.id} className="rounded-2xl border border-border bg-background/60 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={alert.severity === "critical" || alert.severity === "high" ? "danger" : "warning"}>
                      {alert.severity.toUpperCase()} · Level {alert.escalation_level}
                    </Badge>
                    <Badge variant={alert.status === "open" ? "danger" : "success"}>{alert.status}</Badge>
                  </div>
                  <p className="text-sm font-medium text-foreground">{alert.message}</p>
                  <p className="text-xs text-muted-foreground">Channel status: {alert.notification_status}</p>
                  {alert.status === "open" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={ackMutation.isPending}
                      onClick={() => ackMutation.mutate(alert.id)}
                    >
                      Acknowledge Alert
                    </Button>
                  )}
                </div>
              ))
            ) : (
              <EmptyState
                title="No safety alerts"
                description="All linked parents are clear with no open safety alerts."
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
