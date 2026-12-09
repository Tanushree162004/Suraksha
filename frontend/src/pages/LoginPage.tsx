import { useState } from "react";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common/Card";
import { Input, Label } from "@/components/common/FormControls";
import { ErrorState } from "@/components/common/States";
import { useAuth } from "@/context/AuthContext";

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      navigate(user.role === "caregiver" ? "/caregiver/dashboard" : "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (role: "parent" | "caregiver") => {
    setError(null);
    setSubmitting(true);
    try {
      const user = await demoLogin(role);
      navigate(user.role === "caregiver" ? "/caregiver/dashboard" : "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
      <div className="grid gap-8 lg:grid-cols-12 items-stretch">
        {/* Editorial Left Panel */}
        <div className="hidden lg:flex lg:col-span-5 rounded-3xl bg-[#0F4C4C] text-[#FAF7F2] p-8 flex-col justify-between shadow-elevated">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#A7E3D7]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Trusted Family Care
            </span>
            <h1 className="font-serif text-3xl font-semibold leading-snug">
              Thoughtful daily support for the people who raised us.
            </h1>
            <p className="text-sm text-white/80 leading-relaxed">
              Sign in to manage routines, confirm medications, speak with your bilingual AI
              companion, or check on linked parents.
            </p>
          </div>
          <ul className="space-y-3 text-sm text-white/90 pt-8 border-t border-white/15">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#A7E3D7] shrink-0" />
              <span>6-Agent LangGraph Companion with live trace</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#A7E3D7] shrink-0" />
              <span>Human-in-the-Loop schedule change approvals</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#A7E3D7] shrink-0" />
              <span>Deterministic backend SOS escalation</span>
            </li>
          </ul>
        </div>

        {/* Right Auth Panel */}
        <div className="lg:col-span-7 space-y-5">
          <Card className="shadow-elevated">
            <CardHeader>
              <CardTitle className="font-serif text-2xl sm:text-3xl font-semibold">
                Welcome back
              </CardTitle>
              <CardDescription>
                Sign in to access your Suraksha dashboard and AI companion.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && <ErrorState title="Sign in failed" message={error} />}

                <div>
                  <Label htmlFor="login-email">Email Address</Label>
                  <Input
                    id="login-email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="login-password">Password</Label>
                  <Input
                    id="login-password"
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <Button type="submit" size="lg" className="w-full" loading={submitting}>
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>

              <p className="mt-5 text-center text-sm text-muted-foreground">
                New to Suraksha?{" "}
                <Link to="/register" className="font-semibold text-primary hover:underline">
                  Create an account
                </Link>
              </p>
            </CardContent>
          </Card>

          <Card className="border-primary/20 bg-secondary/45">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2 text-primary">
                <Sparkles className="h-4 w-4" />
                Instant Evaluation Accounts (Synthetic Data)
              </CardTitle>
              <CardDescription>
                Try the live application immediately as a linked Parent or Caregiver.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <Button
                type="button"
                variant="primary"
                disabled={submitting}
                onClick={() => void handleDemo("parent")}
              >
                Try Parent Demo
              </Button>
              <Button
                type="button"
                variant="outline"
                className="bg-card"
                disabled={submitting}
                onClick={() => void handleDemo("caregiver")}
              >
                Try Caregiver Demo
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
