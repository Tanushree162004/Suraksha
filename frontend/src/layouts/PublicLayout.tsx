import { HeartHandshake } from "lucide-react";
import { Link, Outlet } from "react-router-dom";
import { Button } from "@/components/common/Button";

export function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <HeartHandshake className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-xl font-bold tracking-tight">Suraksha</span>
              <span className="block text-xs text-muted-foreground">AI Elder Care Companion</span>
            </div>
          </Link>
          <nav className="flex items-center gap-3">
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
      <footer className="border-t border-border bg-card py-6 text-center text-sm text-muted-foreground px-4">
        Suraksha — Built for calm daily support & caregiver peace of mind. Not a medical or emergency monitoring device.
      </footer>
    </div>
  );
}
