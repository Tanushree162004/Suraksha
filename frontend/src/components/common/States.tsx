import { AlertCircle, Inbox, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "./Button";
import { Card, CardContent } from "./Card";
import { cn } from "@/utils/cn";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-muted", className)} />;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-10 text-center space-y-3">
        <div className="rounded-full bg-secondary p-3 text-primary">
          <Inbox className="h-6 w-6" />
        </div>
        <h4 className="text-lg font-semibold text-foreground">{title}</h4>
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
        {actionLabel && onAction && (
          <Button variant="secondary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
        <div>
          <p className="font-semibold text-sm">{title}</p>
          <p className="text-sm text-red-800">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="shrink-0 bg-white">
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      )}
    </div>
  );
}

export function SafetyNoticeBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-amber-950">
      <ShieldAlert className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
      <p className={cn("leading-relaxed", compact ? "text-xs" : "text-sm")}>
        <strong>Care Support Notice:</strong> Suraksha assists with daily routines, reminders, and caregiver
        coordination. It does <strong>not</strong> provide medical diagnosis, clinically validated fall detection,
        or guaranteed 24/7 emergency monitoring. In a medical emergency, contact local emergency services directly.
      </p>
    </div>
  );
}
