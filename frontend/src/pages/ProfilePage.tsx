import { useState } from "react";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common/Card";
import { Input, Label, Select } from "@/components/common/FormControls";
import { PageHeader } from "@/components/common/PageHeader";
import { ErrorState } from "@/components/common/States";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/services/api";
import type { LanguageCode, User } from "@/types";

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [language, setLanguage] = useState<LanguageCode>(user?.preferred_language || "en");
  const [ecName, setEcName] = useState(user?.emergency_contact_name || "");
  const [ecPhone, setEcPhone] = useState(user?.emergency_contact_phone || "");
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(null);
    try {
      await apiFetch<User>("/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          preferred_language: language,
          emergency_contact_name: ecName.trim() || null,
          emergency_contact_phone: ecPhone.trim() || null,
        }),
      });
      await refreshUser();
      setSavedNotice("Profile updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader title="Profile" description="Manage your personal and emergency contact details." />

      {error && <ErrorState title="Profile save failed" message={error} />}
      {savedNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {savedNotice}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Personal Details</CardTitle>
          <CardDescription>Role: {user?.role} · Email: {user?.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <Label htmlFor="prof-name">Full Name</Label>
              <Input id="prof-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="prof-phone">Phone Number</Label>
                <Input id="prof-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="prof-lang">Preferred Language</Label>
                <Select
                  id="prof-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                </Select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ec-name">Emergency Contact Name</Label>
                <Input id="ec-name" value={ecName} onChange={(e) => setEcName(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="ec-phone">Emergency Contact Phone</Label>
                <Input id="ec-phone" value={ecPhone} onChange={(e) => setEcPhone(e.target.value)} />
              </div>
            </div>
            <Button type="submit" size="lg" loading={saving}>
              Save Profile Changes
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
