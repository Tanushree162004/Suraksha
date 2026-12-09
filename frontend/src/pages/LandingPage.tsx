import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarCheck2,
  HeartPulse,
  MessageSquareHeart,
  Mic,
  Pill,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/common/Card";
import { SafetyNoticeBanner } from "@/components/common/States";

const highlights = [
  {
    icon: MessageSquareHeart,
    title: "Patient AI Companion",
    description: "Friendly, bilingual (English & Hindi) assistant that helps with daily tasks via text or voice.",
  },
  {
    icon: Pill,
    title: "Confirmed Medication Logs",
    description: "Separates gentle reminders from user-confirmed completion so caregivers see accurate history.",
  },
  {
    icon: CalendarCheck2,
    title: "Daily Routines & Check-Ins",
    description: "Track morning walks, hydration, meals, and mood check-ins with calm visual clarity.",
  },
  {
    icon: ShieldCheck,
    title: "Deterministic Safety Escalation",
    description: "One-tap SOS and backend escalation rules that notify linked caregivers reliably.",
  },
  {
    icon: Users,
    title: "Human-in-the-Loop Caregiving",
    description: "Caregivers review activity summaries, alerts, and approve consequential schedule changes.",
  },
  {
    icon: Mic,
    title: "Accessible Voice Support",
    description: "Large controls, readable typography, and voice input/output built for older adults.",
  },
];

export function LandingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16 space-y-14">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="grid gap-10 lg:grid-cols-12 lg:items-center"
      >
        <div className="lg:col-span-7 space-y-6">
          <Badge variant="default">Agentic AI Companion for Ageing Parents</Badge>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground leading-tight">
            Calm daily companionship and trusted caregiver peace of mind.
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl">
            Suraksha empowers ageing parents to manage routines, confirmed medications, and daily wellness check-ins
            through an intuitive bilingual AI companion—while keeping authorized family caregivers informed.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link to="/register">
              <Button size="lg">
                Create Account
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" size="lg">
                Sign In
              </Button>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <Card className="border-primary/20 bg-gradient-to-br from-secondary/60 to-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <HeartPulse className="h-6 w-6" />
                Two Purpose-Built Experiences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl bg-card p-4 border border-border">
                <p className="font-semibold text-foreground">For Ageing Parents</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Large tap targets, English & Hindi voice support, routine checklists, medication confirmations, and
                  an always-visible SOS trigger.
                </p>
              </div>
              <div className="rounded-xl bg-card p-4 border border-border">
                <p className="font-semibold text-foreground">For Authorized Caregivers</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Invite-code linking, daily adherence charts, real-time alert history, and Human-in-the-Loop approvals
                  for sensitive updates.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.section>

      <section className="space-y-6">
        <h2 className="text-2xl sm:text-3xl font-bold text-foreground">Designed for Safety, Clarity, and Agency</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="h-full">
                <CardHeader>
                  <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-lg">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <SafetyNoticeBanner />
    </div>
  );
}
