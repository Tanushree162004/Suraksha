import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarClock,
  HeartHandshake,
  HeartPulse,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircleHeart,
  Mic,
  Pill,
  Settings,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { useAuth } from "@/context/AuthContext";
import { usePreferences } from "@/context/PreferencesContext";
import { apiFetch } from "@/services/api";
import type { SafetyAlert } from "@/types";
import { cn } from "@/utils/cn";

interface NavItem {
  to: string;
  label: string;
  hiLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const parentNav: NavItem[] = [
  { to: "/dashboard", label: "Home", hiLabel: "होम", icon: Home },
  { to: "/companion", label: "AI Companion", hiLabel: "साथी चैट", icon: MessageCircleHeart },
  { to: "/voice", label: "Voice Helper", hiLabel: "आवाज़ सहायक", icon: Mic },
  { to: "/routines", label: "Routines", hiLabel: "दिनचर्या", icon: CalendarClock },
  { to: "/medications", label: "Medications", hiLabel: "दवाइयाँ", icon: Pill },
  { to: "/check-ins", label: "Daily Check-In", hiLabel: "हाल-चाल", icon: HeartPulse },
  { to: "/safety", label: "Safety & SOS", hiLabel: "सुरक्षा / SOS", icon: AlertTriangle },
  { to: "/caregivers", label: "Caregivers", hiLabel: "देखभालकर्ता", icon: Users },
  { to: "/profile", label: "Profile", hiLabel: "प्रोफ़ाइल", icon: UserCircle },
  { to: "/settings", label: "Settings", hiLabel: "सेटिंग्स", icon: Settings },
];

const caregiverNav: NavItem[] = [
  { to: "/caregiver/dashboard", label: "Caregiver Hub", hiLabel: "केयरगिवर हब", icon: LayoutDashboard },
  { to: "/companion", label: "AI Companion", hiLabel: "AI सहायक", icon: MessageCircleHeart },
  { to: "/safety", label: "Safety Alerts", hiLabel: "सुरक्षा अलर्ट", icon: AlertTriangle },
  { to: "/routines", label: "Parent Routines", hiLabel: "दिनचर्या", icon: CalendarClock },
  { to: "/medications", label: "Medications", hiLabel: "दवाइयाँ", icon: Pill },
  { to: "/check-ins", label: "Check-Ins", hiLabel: "चेक-इन", icon: HeartPulse },
  { to: "/caregivers", label: "Linked Parents", hiLabel: "लिंक्ड परिवार", icon: Users },
  { to: "/profile", label: "Profile", hiLabel: "प्रोफ़ाइल", icon: UserCircle },
  { to: "/settings", label: "Settings", hiLabel: "सेटिंग्स", icon: Settings },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { language, setLanguage, largeText, setLargeText } = usePreferences();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = user?.role === "caregiver" ? caregiverNav : parentNav;

  const alertsQuery = useQuery({
    queryKey: ["alerts-nav-count"],
    queryFn: () => apiFetch<SafetyAlert[]>("/alerts?limit=20"),
    retry: false,
  });
  const openAlertsCount = (alertsQuery.data || []).filter((a) => a.status === "open").length;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col border-r border-border bg-card">
        <div className="flex items-center gap-3 px-6 py-5 border-b border-border">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <HeartHandshake className="h-6 w-6" />
          </span>
          <div>
            <Link to={user?.role === "caregiver" ? "/caregiver/dashboard" : "/dashboard"} className="text-xl font-bold">
              Suraksha
            </Link>
            <div className="mt-0.5">
              <Badge variant={user?.role === "caregiver" ? "info" : "default"}>
                {user?.role === "caregiver" ? "Caregiver View" : "Parent View"}
              </Badge>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-1.5" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-foreground hover:bg-muted",
                  )
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{language === "hi" ? item.hiLabel : item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-border p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => setLanguage(language === "en" ? "hi" : "en")}
            >
              {language === "en" ? "EN / हिं" : "हिं / EN"}
            </Button>
            <Button
              variant={largeText ? "secondary" : "outline"}
              size="sm"
              className="flex-1"
              onClick={() => setLargeText(!largeText)}
              title="Toggle larger text size"
            >
              {largeText ? "A+ On" : "A+ Off"}
            </Button>
          </div>
          <Button variant="ghost" size="sm" className="w-full justify-start text-red-700" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-72 bg-card border-r border-border p-5 flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <span className="text-xl font-bold">Suraksha</span>
              <button
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-2 hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 flex-1 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium",
                        isActive ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                      )
                    }
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span>{language === "hi" ? item.hiLabel : item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <Button variant="ghost" className="mt-4 justify-start text-red-700" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-card/95 backdrop-blur-sm px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-border p-2.5 lg:hidden hover:bg-muted"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-sm text-muted-foreground">Signed in as</p>
              <p className="font-semibold text-foreground leading-tight">{user?.full_name || "Suraksha Member"}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {openAlertsCount > 0 && (
              <Link to="/safety">
                <Badge variant="danger">{openAlertsCount} Open Alert</Badge>
              </Link>
            )}
            {user?.role !== "caregiver" && (
              <Link to="/safety">
                <Button variant="danger" size="sm">
                  <AlertTriangle className="h-4 w-4" />
                  SOS Help
                </Button>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
