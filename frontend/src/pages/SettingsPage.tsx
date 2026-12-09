import * as Switch from "@radix-ui/react-switch";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/common/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common/Card";
import { Label, Select } from "@/components/common/FormControls";
import { PageHeader } from "@/components/common/PageHeader";
import { usePreferences } from "@/context/PreferencesContext";
import { apiFetch } from "@/services/api";
import type { LanguageCode } from "@/types";

export function SettingsPage() {
  const { largeText, setLargeText, language, setLanguage, voiceAutoSpeak, setVoiceAutoSpeak } =
    usePreferences();

  const channelsQuery = useQuery({
    queryKey: ["alert-channels"],
    queryFn: () =>
      apiFetch<{ in_app: boolean; sms_configured: boolean; smtp_configured: boolean; summary: string }>(
        "/alerts/channels",
      ),
    retry: false,
  });

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader
        title="Accessibility & App Settings"
        description="Customize readability, voice replies, and language preferences."
      />

      <Card>
        <CardHeader>
          <CardTitle>Elder-Friendly Accessibility</CardTitle>
          <CardDescription>Preferences are saved automatically on this device.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-foreground">Large Text Mode (A+)</p>
              <p className="text-sm text-muted-foreground">Increases base font size across all screens.</p>
            </div>
            <Switch.Root
              checked={largeText}
              onCheckedChange={setLargeText}
              aria-label="Toggle large text mode"
              className="h-7 w-12 rounded-full bg-muted data-[state=checked]:bg-primary transition-colors p-0.5"
            >
              <Switch.Thumb className="block h-6 w-6 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-5" />
            </Switch.Root>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-foreground">Voice Auto-Speak Responses</p>
              <p className="text-sm text-muted-foreground">
                Read companion answers aloud using browser speech synthesis.
              </p>
            </div>
            <Switch.Root
              checked={voiceAutoSpeak}
              onCheckedChange={setVoiceAutoSpeak}
              aria-label="Toggle voice auto speak"
              className="h-7 w-12 rounded-full bg-muted data-[state=checked]:bg-primary transition-colors p-0.5"
            >
              <Switch.Thumb className="block h-6 w-6 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-5" />
            </Switch.Root>
          </div>

          <div>
            <Label htmlFor="settings-lang">Interface &amp; Companion Language</Label>
            <Select
              id="settings-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            >
              <option value="en">English (en-IN)</option>
              <option value="hi">Hindi (हिन्दी · hi-IN)</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>External Notification Channels</CardTitle>
          <CardDescription>
            {channelsQuery.data?.summary || "Live configuration status from Suraksha backend."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">In-App Caregiver Alerts</span>
            <Badge variant="success">Active</Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">External SMS Dispatch</span>
            <Badge variant={channelsQuery.data?.sms_configured ? "success" : "warning"}>
              {channelsQuery.data?.sms_configured ? "Configured" : "Not Configured (Logged In-App)"}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">External Email (SMTP)</span>
            <Badge variant={channelsQuery.data?.smtp_configured ? "success" : "warning"}>
              {channelsQuery.data?.smtp_configured ? "Configured" : "Not Configured (Logged In-App)"}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
