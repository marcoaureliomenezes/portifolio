import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "@/App";
import { ErrorBoundary } from "@/components/ErrorBoundary";

vi.mock("@/components/portfolio/Portfolio", () => ({
  Portfolio: () => {
    throw new Error("boom");
  },
}));

const ALERT = "Could not load the site. Please reload the page.";

function Thrower(): never {
  throw new Error("boom");
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  window.history.pushState({}, "", "/");
  vi.restoreAllMocks();
});

describe("ErrorBoundary", () => {
  it("shows the load-failure alert when a child throws on render", () => {
    render(
      <ErrorBoundary>
        <Thrower />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("alert").textContent).toBe(ALERT);
  });

  it("renders a child that does not throw", () => {
    render(
      <ErrorBoundary>
        <p>healthy child</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText("healthy child")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("App wraps its tree: a throwing Portfolio at / shows the alert", async () => {
    window.history.pushState({}, "", "/");
    render(<App />);
    expect((await screen.findByRole("alert")).textContent).toBe(ALERT);
  });
});
