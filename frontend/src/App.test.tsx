import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("Suraksha App Foundation", () => {
  it("renders landing page with navigation and safety notice", () => {
    window.history.pushState({}, "", "/");
    render(<App />);
    expect(screen.getByText(/Calm daily companionship and trusted caregiver peace of mind/i)).toBeInTheDocument();
    expect(screen.getByText(/Care Support Notice:/i)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Sign In/i }).length).toBeGreaterThan(0);
  });

  it("renders registration page with parent and caregiver roles", () => {
    window.history.pushState({}, "", "/register");
    render(<App />);
    expect(screen.getByText(/Create your Suraksha account/i)).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Parent/i })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Caregiver/i })).toBeInTheDocument();
  });
});
