import { useState } from "react";
import { ArrowRight, HeartHandshake } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common/Card";
import { Input, Label, Select } from "@/components/common/FormControls";
import { ErrorState } from "@/components/common/States";
import { useAuth } from "@/context/AuthContext";
import type { LanguageCode, UserRole } from "@/types";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("parent");
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>("en");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    setSubmitting(true);
    try {
      const user = await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role,
        phone: phone.trim() || undefined,
        preferred_language: preferredLanguage,
      });
      navigate(user.role === "caregiver" ? "/caregiver/dashboard" : "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:py-14">
      <Card className="shadow-elevated">
        <CardHeader className="space-y-2">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-primary">
            <HeartHandshake className="h-3.5 w-3.5" />
            <span>Join Suraksha</span>
          </div>
          <CardTitle className="font-serif text-2xl sm:text-3xl font-semibold">
            Create your Suraksha account
          </CardTitle>
          <CardDescription>
            Choose whether you are using Suraksha as a Parent or a Caregiver.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <ErrorState title="Could not create account" message={error} />}

            <div>
              <Label htmlFor="role">I am registering as</Label>
              <Select id="role" value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
                <option value="parent">Parent (Daily Companion &amp; Care)</option>
                <option value="caregiver">Caregiver / Family Member</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="full_name">Full Name</Label>
              <Input
                id="full_name"
                required
                placeholder="e.g., Asha Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="phone">Phone (Optional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+91 98XXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="language">Preferred Language</Label>
                <Select
                  id="language"
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="password">Password (minimum 8 characters)</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={8}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <Button type="submit" size="lg" className="w-full" loading={submitting}>
              Create Account
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
          <p className="mt-5 text-center text-sm text-muted-foreground">
            Already registered?{" "}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Sign in here
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
