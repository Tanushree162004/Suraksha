import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  HeartPulse,
  MessageCircleHeart,
  Mic,
  Pill,
  Sparkles,
  Users,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common/Card";
import { EmptyState, ErrorState, SafetyNoticeBanner, Skeleton } from "@/components/common/States";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/services/api";
import type { CaregiverLink, DailySummary, Medication, Routine, SafetyAlert } from "@/types";

export function ParentDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const summaryQuery = useQuery({
    queryKey: ["daily-summary", "self"],
    queryFn: () => apiFetch<DailySummary>("/summaries/today"),
    retry: false,
  });

  const routinesQuery = useQuery({
    queryKey: ["routines"],
    queryFn: () => apiFetch<Routine[]>("/routines"),
    retry: false,
  });

  const medicationsQuery = useQuery({
    queryKey: ["medications"],
    queryFn: () => apiFetch<Medication[]>("/medications"),
    retry: false,
  });

  const alertsQuery = useQuery({
    queryKey: ["alerts"],
    queryFn: () => apiFetch<SafetyAlert[]>("/alerts"),
    retry: false,
  });

  const caregiversQuery = useQuery({
    queryKey: ["caregivers"],
    queryFn: () => apiFetch<CaregiverLink[]>("/caregivers"),
    retry: false,
  });

  const completeRoutineMutation = useMutation({
    mutationFn: (id: string) => apiFetch<Routine>(`/routines/${id}/complete`, { method: "POST" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["routines"] });
      void queryClient.invalidateQueries({ queryKey: ["daily-summary"] });
    },
  });

  const confirmMedMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/medications/${id}/confirm`, {
        method: "POST",
        body: JSON.stringify({ status: "confirmed_taken" }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["medications"] });
      void queryClient.invalidateQueries({ queryKey: ["daily-summary"] });
    },
  });

  const activeError =
    summaryQuery.error || routinesQuery.error || medicationsQuery.error || alertsQuery.error;

  const refetchAll = () => {
    void summaryQuery.refetch();
    void routinesQuery.refetch();
    void medicationsQuery.refetch();
    void alertsQuery.refetch();
    void caregiversQuery.refetch();
  };

  const totalTasks =
    (summaryQuery.data?.routines_total || 0) + (summaryQuery.data?.medications_total || 0);
  const doneTasks =
    (summaryQuery.data?.routines_completed || 0) + (summaryQuery.data?.medications_confirmed || 0);
  const completionPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Warm Editorial Hero Wellness Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0F4C4C] via-[#135A57] to-[#1A6B66] text-[#FAF7F2] p-6 sm:p-8 shadow-elevated">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#A7E3D7]">
              <Sparkles className="h-3.5 w-3.5" />
              Your Daily Care Companion
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight">
              Namaste, {user?.full_name || "Friend"}
            </h1>
            <p className="text-base text-white/85 leading-relaxed">
              {summaryQuery.data?.narrative_summary ||
                "Here is your calm daily overview for routines, medicines, and caregiver support."}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/companion">
                <Button size="lg" className="bg-[#FAF7F2] text-[#0F4C4C] hover:bg-white rounded-2xl">
                  <MessageCircleHeart className="h-5 w-5" />
                  Talk to Suraksha
                </Button>
              </Link>
              <Link to="/voice">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20 rounded-2xl"
                >
                  <Mic className="h-5 w-5" />
                  Voice Helper
                </Button>
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-5 rounded-2xl bg-white/10 border border-white/15 p-5 backdrop-blur-xs shrink-0">
            <div className="relative h-20 w-20 flex items-center justify-center">
              <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="7"
                  fill="none"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  stroke="#F4A261"
                  strokeWidth="7"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={213.6}
                  strokeDashoffset={213.6 - (213.6 * completionPct) / 100}
                />
              </svg>
              <span className="absolute font-serif text-xl font-bold text-white">{completionPct}%</span>
            </div>
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-white">Daily Progress</p>
              <p className="text-white/80">
                {doneTasks} of {totalTasks} completed
              </p>
              <p className="text-xs text-[#A7E3D7]">
                Mood: <span className="capitalize font-semibold">{summaryQuery.data?.latest_check_in?.mood || "Pending"}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <SafetyNoticeBanner compact />

      {activeError && (
        <ErrorState
          title="Could not sync live dashboard data"
          message={activeError instanceof Error ? activeError.message : "Backend unavailable."}
          onRetry={refetchAll}
        />
      )}

      {/* Quick KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:shadow-elevated">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2 font-semibold">
              <CalendarClock className="h-4 w-4 text-primary" />
              Today&apos;s Routines
            </CardDescription>
            <CardTitle className="font-serif text-3xl">
              {summaryQuery.isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : summaryQuery.data ? (
                `${summaryQuery.data.routines_completed} / ${summaryQuery.data.routines_total}`
              ) : (
                "—"
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link to="/routines" className="text-sm font-semibold text-primary hover:underline">
              Open routines →
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-elevated">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2 font-semibold">
              <Pill className="h-4 w-4 text-primary" />
              Confirmed Medications
            </CardDescription>
            <CardTitle className="font-serif text-3xl">
              {summaryQuery.isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : summaryQuery.data ? (
                `${summaryQuery.data.medications_confirmed} / ${summaryQuery.data.medications_total}`
              ) : (
                "—"
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link to="/medications" className="text-sm font-semibold text-primary hover:underline">
              Confirm doses →
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-elevated">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2 font-semibold">
              <HeartPulse className="h-4 w-4 text-primary" />
              Daily Check-In
            </CardDescription>
            <CardTitle className="font-serif text-3xl capitalize">
              {summaryQuery.isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                summaryQuery.data?.latest_check_in?.mood || "Pending"
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link to="/check-ins" className="text-sm font-semibold text-primary hover:underline">
              Record check-in →
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-elevated">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              Safety Alerts
            </CardDescription>
            <CardTitle className="font-serif text-3xl">
              {summaryQuery.isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                summaryQuery.data?.open_alerts_count ?? 0
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link to="/safety" className="text-sm font-semibold text-destructive hover:underline">
              Safety &amp; SOS →
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Today Cards */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s Routines</CardTitle>
            <CardDescription>Daily walks, hydration, meals, and planned activities.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {routinesQuery.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : routinesQuery.data && routinesQuery.data.length > 0 ? (
              routinesQuery.data.slice(0, 4).map((routine) => (
                <div
                  key={routine.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background/60 p-4"
                >
                  <div>
                    <p className="font-semibold text-foreground">{routine.title}</p>
                    <p className="text-xs font-mono text-muted-foreground mt-0.5">
                      {routine.scheduled_time} · {routine.frequency}
                    </p>
                  </div>
                  {routine.completed_today ? (
                    <Badge variant="success">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Done
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={completeRoutineMutation.isPending}
                      onClick={() => completeRoutineMutation.mutate(routine.id)}
                    >
                      <Check className="h-4 w-4" />
                      Mark Done
                    </Button>
                  )}
                </div>
              ))
            ) : (
              <EmptyState
                title="No routines yet"
                description="Add a morning walk, meal reminder, or evening call to start your daily schedule."
                actionLabel="Manage Routines"
                onAction={() => navigate("/routines")}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Medication Reminders &amp; Confirmations</CardTitle>
            <CardDescription>
              Reminders show scheduled doses; &ldquo;Confirmed&rdquo; is recorded only when you mark them taken.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {medicationsQuery.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : medicationsQuery.data && medicationsQuery.data.length > 0 ? (
              medicationsQuery.data.slice(0, 4).map((med) => (
                <div
                  key={med.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background/60 p-4"
                >
                  <div>
                    <p className="font-semibold text-foreground">
                      {med.name}{" "}
                      <span className="text-sm font-normal text-muted-foreground">({med.dosage})</span>
                    </p>
                    <p className="text-xs font-mono text-muted-foreground mt-0.5">
                      Scheduled: {med.schedule_time}
                    </p>
                  </div>
                  {med.confirmed_today ? (
                    <Badge variant="success">Confirmed Taken</Badge>
                  ) : (
                    <Button
                      size="sm"
                      loading={confirmMedMutation.isPending}
                      onClick={() => confirmMedMutation.mutate(med.id)}
                    >
                      <Check className="h-4 w-4" />
                      Confirm Taken
                    </Button>
                  )}
                </div>
              ))
            ) : (
              <EmptyState
                title="No medications added"
                description="Add your medication schedule on the Medications page to track reminders and confirmations."
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Caregivers & Summary */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Linked Caregivers
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {caregiversQuery.isLoading ? (
              <Skeleton className="h-16 w-full" />
            ) : caregiversQuery.data && caregiversQuery.data.length > 0 ? (
              caregiversQuery.data.map((link) => (
                <div
                  key={link.id}
                  className="flex items-center justify-between rounded-2xl border border-border bg-background/60 p-4"
                >
                  <div>
                    <p className="font-semibold">{link.caregiver_name || "Pending Invite"}</p>
                    <p className="text-sm text-muted-foreground">{link.relationship_label}</p>
                  </div>
                  <Badge variant={link.status === "active" ? "success" : "warning"}>{link.status}</Badge>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No caregivers linked yet.{" "}
                <Link to="/caregivers" className="font-semibold text-primary hover:underline">
                  Generate an invite code →
                </Link>
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Activity Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-base text-muted-foreground leading-relaxed">
              {summaryQuery.data?.narrative_summary ||
                "Once your routines, medication logs, and check-ins are recorded, Suraksha will summarize your day here."}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
