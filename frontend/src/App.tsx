import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { PreferencesProvider } from "@/context/PreferencesContext";
import { AppLayout } from "@/layouts/AppLayout";
import { ProtectedRoute } from "@/layouts/ProtectedRoute";
import { PublicLayout } from "@/layouts/PublicLayout";
import { CaregiverDashboardPage } from "@/pages/CaregiverDashboardPage";
import { CaregiverManagementPage } from "@/pages/CaregiverManagementPage";
import { ChatPage } from "@/pages/ChatPage";
import { CheckInsPage } from "@/pages/CheckInsPage";
import { LandingPage } from "@/pages/LandingPage";
import { LoginPage } from "@/pages/LoginPage";
import { MedicationsPage } from "@/pages/MedicationsPage";
import { ParentDashboardPage } from "@/pages/ParentDashboardPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { RegisterPage } from "@/pages/RegisterPage";
import { RoutinesPage } from "@/pages/RoutinesPage";
import { SafetyAlertsPage } from "@/pages/SafetyAlertsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { VoiceAssistantPage } from "@/pages/VoiceAssistantPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PreferencesProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>

              {/* Authenticated Routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/dashboard" element={<ParentDashboardPage />} />
                  <Route path="/caregiver/dashboard" element={<CaregiverDashboardPage />} />
                  <Route path="/companion" element={<ChatPage />} />
                  <Route path="/voice" element={<VoiceAssistantPage />} />
                  <Route path="/routines" element={<RoutinesPage />} />
                  <Route path="/medications" element={<MedicationsPage />} />
                  <Route path="/check-ins" element={<CheckInsPage />} />
                  <Route path="/safety" element={<SafetyAlertsPage />} />
                  <Route path="/caregivers" element={<CaregiverManagementPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </PreferencesProvider>
    </QueryClientProvider>
  );
}
