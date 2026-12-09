import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  HeartPulse,
  MessageCircleHeart,
  Mic,
  Pill,
  Users,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common/Card";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, ErrorState, SafetyNoticeBanner, Skeleton } from "@/components/common/States";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/services/api";
import type { CaregiverLink, DailySummary, Medication, Routine, SafetyAlert } from "@/types";

export function ParentDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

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

  const activeError =
    summaryQuery.error || routinesQuery.error || medicationsQuery.error || alertsQuery.error;

  const refetchAll = () => {
    void summaryQuery.refetch();
    void routinesQuery.refetch();
    void medicationsQuery.refetch();
    void alertsQuery.refetch();
    void caregiversQuery.refetch();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Namaste, ${user?.full_name || "Friend"}`}
        description="Here is your calm daily overview for routines, medicines, and caregiver support."
        actions={
          <>
            <Link to="/companion">
              <Button size="lg">
                <MessageCircleHeart className="h-5 w-5" />
                Talk to Suraksha
              </Button>
            </Link>
            <Link to="/voice">
              <Button variant="secondary" size="lg">
                <Mic className="h-5 w-5" />
                Voice Helper
              </Button>
            </Link>
          </>
        }
      />

      <SafetyNoticeBanner compact />

      {activeError && (
        <ErrorState
          title="Could not sync live dashboard data"
          message={activeError instanceof Error ? activeError.message : "Backend unavailable."}
          onRetry={refetchAll}
        />
      )}

      {/* Summary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-primary" />
              Today&apos;s Routines
            </CardDescription>
            <CardTitle className="text-2xl">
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

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Pill className="h-4 w-4 text-primary" />
              Confirmed Medications
            </CardDescription>
            <CardTitle className="text-2xl">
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

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <HeartPulse className="h-4 w-4 text-primary" />
              Daily Check-In
            </CardDescription>
            <CardTitle className="text-2xl capitalize">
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

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              Safety Alerts
            </CardDescription>
            <CardTitle className="text-2xl">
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

      {/* Main Details Grid */}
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
                  className="flex items-center justify-between rounded-xl border border-border p-3.5"
                >
                  <div>
                    <p className="font-semibold text-foreground">{routine.title}</p>
                    <p className="text-sm text-muted-foreground">{routine.scheduled_time}</p>
                  </div>
                  <Badge variant={routine.completed_today ? "success" : "muted"}>
                    {routine.completed_today ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Done
                      </>
                    ) : (
                      "Scheduled"
                    )}
                  </Badge>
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
                  className="flex items-center justify-between rounded-xl border border-border p-3.5"
                >
                  <div>
                    <p className="font-semibold text-foreground">
                      {med.name} <span className="text-sm font-normal text-muted-foreground">({med.dosage})</span>
                    </p>
                    <p className="text-sm text-muted-foreground">Scheduled: {med.schedule_time}</p>
                  </div>
                  <Badge variant={med.confirmed_today ? "success" : med.reminder_sent_today ? "warning" : "muted"}>
                    {med.confirmed_today ? "Confirmed Taken" : med.reminder_sent_today ? "Reminded" : "Upcoming"}
                  </Badge>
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
                <div key={link.id} className="flex items-center justify-between rounded-xl border border-border p-3.5">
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
