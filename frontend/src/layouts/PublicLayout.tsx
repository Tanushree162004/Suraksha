import { Link, Outlet } from "react-router-dom";
import { Button } from "@/components/common/Button";
import { SurakshaLogo } from "@/components/common/SurakshaLogo";

export function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-3 group">
            <SurakshaLogo size={42} />
            <div>
              <span className="block font-serif text-xl font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
                Suraksha
              </span>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Elder Care Companion
              </span>
            </div>
          </Link>
          <nav className="flex items-center gap-2.5 sm:gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-border/80 bg-card/70 py-8 text-center text-sm text-muted-foreground px-4">
        <div className="mx-auto max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="font-medium text-foreground">
            Suraksha — Calm daily support &amp; family peace of mind.
          </span>
          <span className="text-xs">
            Daily wellness companion only — not a medical diagnosis or 24/7 emergency monitoring device.
          </span>
        </div>
      </footer>
    </div>
  );
}
