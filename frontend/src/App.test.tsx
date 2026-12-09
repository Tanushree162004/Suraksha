import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "./App";
import { PreferencesProvider } from "./context/PreferencesContext";
import { SettingsPage } from "./pages/SettingsPage";
import { VoiceAssistantPage } from "./pages/VoiceAssistantPage";

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <PreferencesProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </PreferencesProvider>
    </QueryClientProvider>,
  );
}

describe("Suraksha App Foundation", () => {
  it("renders landing page with navigation and safety notice", () => {
    window.history.pushState({}, "", "/");
    render(<App />);
    expect(screen.getByText(/Calm daily companionship and trusted caregiver peace of mind/i)).toBeInTheDocument();
    expect(screen.getByText(/Care Support Notice:/i)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Sign In/i }).length).toBeGreaterThan(0);
  });

  it("renders login page with synthetic evaluator demo buttons", () => {
    window.history.pushState({}, "", "/login");
    render(<App />);
    expect(screen.getByRole("button", { name: /Try Parent Demo/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Try Caregiver Demo/i })).toBeInTheDocument();
  });

  it("renders registration page with parent and caregiver roles", () => {
    window.history.pushState({}, "", "/register");
    render(<App />);
    expect(screen.getByText(/Create your Suraksha account/i)).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Parent/i })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Caregiver/i })).toBeInTheDocument();
  });

  it("renders voice assistant with EN/HI toggle and text fallback", () => {
    renderWithProviders(<VoiceAssistantPage />);
    expect(screen.getByText(/Voice Companion/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Text fallback/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /हिन्दी/i }));
    expect(screen.getByText(/आज का सारांश बताएं/i)).toBeInTheDocument();
  });

  it("renders settings page and toggles large text mode", () => {
    renderWithProviders(<SettingsPage />);
    const toggle = screen.getByRole("switch", { name: /Toggle large text mode/i });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "true");
  });
});
