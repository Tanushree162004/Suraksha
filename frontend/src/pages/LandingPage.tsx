import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  HeartHandshake,
  HeartPulse,
  Lock,
  MessageSquareHeart,
  Mic,
  Pill,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { SafetyNoticeBanner } from "@/components/common/States";

const parentSteps = [
  {
    step: "01",
    title: "Daily Overview & Wellness Check-In",
    desc: "Start the day with large-print routines, mood check-ins, and a visual daily progress ring.",
  },
  {
    step: "02",
    title: "Talk or Type in English & हिन्दी",
    desc: "Ask the AI Companion to list medicines, add a walk reminder, or summarize the day via chat or voice.",
  },
  {
    step: "03",
    title: "Confirm Doses & Two-Tap SOS",
    desc: "Tap 'Confirm Taken' only when medicine is taken, or send an instant SOS alert to linked family.",
  },
];

const caregiverSteps = [
  {
    step: "01",
    title: "Link Securely via Invite Code",
    desc: "Accept a parent's single-use invite code so access is always parent-authorized.",
  },
  {
    step: "02",
    title: "Monitor Adherence & Live Alerts",
    desc: "View confirmed vs. scheduled doses, daily wellness trends, and acknowledge SOS alerts immediately.",
  },
  {
    step: "03",
    title: "Approve Consequential AI Changes",
    desc: "Review Human-in-the-Loop approval cards before any routine deletion or schedule change takes effect.",
  },
];

export function LandingPage() {
  const [previewTab, setPreviewTab] = useState<"parent" | "caregiver">("parent");

  return (
    <div className="space-y-20 pb-16">
      {/* Full-Bleed Hero with Family Care Photograph Background */}
      <section className="relative overflow-hidden border-b border-border/80">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/images/hero-family-care.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#FAF7F2]/95 via-[#FAF7F2]/85 to-[#0F4C4C]/45"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="grid gap-10 lg:grid-cols-12 lg:items-center"
          >
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-white/85 backdrop-blur-sm px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-primary shadow-sm">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Bilingual AI Care · English &amp; हिन्दी</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.35rem] font-semibold tracking-tight text-foreground leading-[1.1]">
                Calm daily companionship and trusted caregiver peace of mind.
              </h1>

              <p className="text-lg text-foreground/85 leading-relaxed font-medium">
                Suraksha helps ageing parents stay independent with warm voice &amp; chat guidance,
                confirmed medication tracking, and daily check-ins—while keeping authorized family
                caregivers calmly connected.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link to="/register">
                  <Button size="xl" className="rounded-2xl shadow-md">
                    Create Free Account
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="xl" className="rounded-2xl bg-white/90 backdrop-blur-sm">
                    Sign In / Live Demo
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-foreground/80">
                <span className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  No complex medical jargon
                </span>
                <span className="flex items-center gap-2 font-semibold">
                  <Lock className="h-4 w-4 text-primary" />
                  Human-in-the-Loop safety gates
                </span>
              </div>
            </div>

            {/* Interactive Dual-Experience Product Showcase */}
            <div className="lg:col-span-6">
              <div className="rounded-[1.75rem] border border-white/60 bg-white/92 backdrop-blur-md p-5 sm:p-6 shadow-elevated space-y-5">
                <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-[#E76F51]" />
                    <span className="h-3 w-3 rounded-full bg-[#E9C46A]" />
                    <span className="h-3 w-3 rounded-full bg-[#2A9D8F]" />
                  </div>
                  <div className="inline-flex rounded-xl bg-muted p-1">
                    <button
                      type="button"
                      onClick={() => setPreviewTab("parent")}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                        previewTab === "parent"
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Parent View
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTab("caregiver")}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                        previewTab === "caregiver"
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Caregiver View
                    </button>
                  </div>
                </div>

                {previewTab === "parent" ? (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-[#F4EFE6] p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                          Good Morning, Asha
                        </p>
                        <p className="font-serif text-xl font-semibold text-foreground mt-0.5">
                          2 of 3 daily habits complete
                        </p>
                      </div>
                      <div className="h-12 w-12 rounded-full border-4 border-primary flex items-center justify-center text-xs font-bold text-primary bg-card">
                        67%
                      </div>
                    </div>

                    <div className="rounded-2xl border border-border p-4 space-y-2.5 bg-background/70">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-sm font-bold text-foreground">
                          <MessageSquareHeart className="h-4 w-4 text-primary" />
                          Suraksha Companion
                        </span>
                        <Badge variant="success">Live Trace · 3 steps</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        &ldquo;I logged your morning Vitamin D3 confirmation. Would you like me to remind you for your 6:00 PM walk?&rdquo;
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-border p-3.5 bg-card">
                        <p className="text-xs text-muted-foreground">Vitamin D3</p>
                        <p className="text-sm font-bold text-emerald-700 mt-1 flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4" /> Confirmed Taken
                        </p>
                      </div>
                      <div className="rounded-xl border border-red-200 bg-red-50/80 p-3.5">
                        <p className="text-xs text-red-800 font-semibold">Emergency Support</p>
                        <p className="text-sm font-bold text-red-700 mt-1 flex items-center gap-1.5">
                          <BellRing className="h-4 w-4" /> 2-Tap SOS Ready
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-secondary/70 p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                          Linked Parent · Active
                        </p>
                        <p className="font-serif text-xl font-semibold text-foreground mt-0.5">
                          Asha Sharma — Feeling Good (4/5)
                        </p>
                      </div>
                      <Badge variant="success">All Clear</Badge>
                    </div>

                    <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                          Human-in-the-Loop Approval
                        </span>
                        <Badge variant="warning">Pending Review</Badge>
                      </div>
                      <p className="text-sm font-medium text-amber-950">
                        AI Companion proposed updating Evening Walk reminder from 18:00 to 18:30.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-border p-3.5 bg-card">
                        <p className="text-xs text-muted-foreground">Confirmed Doses</p>
                        <p className="text-lg font-bold text-foreground mt-0.5">1 / 1 Today</p>
                      </div>
                      <div className="rounded-xl border border-border p-3.5 bg-card">
                        <p className="text-xs text-muted-foreground">Safety Escalation</p>
                        <p className="text-lg font-bold text-primary mt-0.5">Deterministic</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-20">
        {/* How Both Parent & Caregiver Use Suraksha */}
        <section className="space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
              How Suraksha Works
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-foreground">
              Designed for both parents and family caregivers.
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-border bg-card p-7 shadow-soft space-y-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-serif text-2xl font-semibold text-foreground">
                  <HeartHandshake className="h-6 w-6 text-primary" />
                  For Ageing Parents
                </span>
                <Badge variant="default">Parent Journey</Badge>
              </div>
              <div className="space-y-4">
                {parentSteps.map((item) => (
                  <div key={item.step} className="flex gap-4 rounded-2xl bg-background/70 border border-border/70 p-4">
                    <span className="font-mono text-sm font-bold text-primary shrink-0">{item.step}</span>
                    <div>
                      <p className="font-semibold text-foreground">{item.title}</p>
                      <p className="text-sm text-muted-foreground mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-border bg-card p-7 shadow-soft space-y-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-serif text-2xl font-semibold text-foreground">
                  <Users className="h-6 w-6 text-primary" />
                  For Family Caregivers
                </span>
                <Badge variant="info">Caregiver Journey</Badge>
              </div>
              <div className="space-y-4">
                {caregiverSteps.map((item) => (
                  <div key={item.step} className="flex gap-4 rounded-2xl bg-background/70 border border-border/70 p-4">
                    <span className="font-mono text-sm font-bold text-primary shrink-0">{item.step}</span>
                    <div>
                      <p className="font-semibold text-foreground">{item.title}</p>
                      <p className="text-sm text-muted-foreground mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Bento Feature Grid */}
        <section className="space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
              Thoughtfully Engineered
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-foreground">
              Built around real family trust, not generic chat.
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-12">
            <div className="md:col-span-7 rounded-3xl border border-border bg-card p-7 shadow-soft flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                  <MessageSquareHeart className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-foreground">
                  Multi-Agent AI Companion with Live Transparency
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  Six specialized agents (Companion, Routine, Medication, Safety, Caregiver, Daily Summary)
                  collaborate behind a strict prompt-injection guardrail—streaming interactive cards and live execution steps.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="default">SSE Streaming + Stop</Badge>
                <Badge variant="info">Generative UI Cards</Badge>
                <Badge variant="warning">HITL Confirmations</Badge>
              </div>
            </div>

            <div className="md:col-span-5 rounded-3xl border border-border bg-[#0F4C4C] text-[#FAF7F2] p-7 shadow-soft flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-[#A7E3D7]">
                  <Mic className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold">Speak Naturally in English or हिन्दी</h3>
                <p className="text-white/80 leading-relaxed">
                  Tap-to-speak microphone orb, automatic voice replies with Replay/Stop controls,
                  Large Text Mode (`A+`), and effortless text fallback.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-[#A7E3D7]">
                <span className="h-2 w-2 rounded-full bg-[#F4A261]" />
                <span>en-IN · hi-IN Web Speech Support</span>
              </div>
            </div>

            <div className="md:col-span-4 rounded-3xl border border-border bg-card p-6 shadow-soft space-y-3">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Pill className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold">Reminders ≠ Confirmed Intake</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Suraksha separates system reminders from user-confirmed completion logs so families never guess.
              </p>
            </div>

            <div className="md:col-span-4 rounded-3xl border border-border bg-card p-6 shadow-soft space-y-3">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold">Deterministic SOS Escalation</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Emergency phrases and SOS triggers invoke deterministic backend escalation rules—never LLM guesswork alone.
              </p>
            </div>

            <div className="md:col-span-4 rounded-3xl border border-border bg-card p-6 shadow-soft space-y-3">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold">Verified Caregiver Linking</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Single-use invite codes bind parents and caregivers with strict server-side authorization checks.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-primary/15 bg-secondary/45 p-7 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-primary font-bold text-sm">
              <HeartPulse className="h-4 w-4" />
              <span>Instant Interactive Demo</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-foreground">
              Try both the Parent and Caregiver experience in one click.
            </h2>
          </div>
          <Link to="/login" className="shrink-0">
            <Button size="lg" className="rounded-2xl">
              Open Live Demo Accounts
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </section>

        <SafetyNoticeBanner />
      </div>
    </div>
  );
}
