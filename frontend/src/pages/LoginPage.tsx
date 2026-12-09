import { useState } from "react";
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
    <div className="mx-auto max-w-md px-4 py-12 space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Welcome back</CardTitle>
          <CardDescription>Sign in to access your Suraksha dashboard and AI companion.</CardDescription>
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

      <Card className="bg-secondary/35">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Instant Evaluation Accounts (Synthetic Data)</CardTitle>
          <CardDescription>Try the live application immediately as a linked Parent or Caregiver.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <Button
            type="button"
            variant="secondary"
            disabled={submitting}
            onClick={() => void handleDemo("parent")}
          >
            Try Parent Demo
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => void handleDemo("caregiver")}
          >
            Try Caregiver Demo
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
