/**
 * LanguageContext.test.tsx — T-FE-QUAL-07 (updated T-PC-B-08)
 *
 * Tests for localStorage persistence in LanguageProvider.
 *
 * T-PC-B-08 update: LanguageProvider now loads content asynchronously.
 * It renders `null` until the first locale is loaded (option b). Tests
 * must use `waitFor` to assert after the async load settles.
 *
 * Scenarios:
 *   1. First visit (no localStorage) → falls back to navigator.language detection
 *   2. Return visit (localStorage["lang"] set) → localStorage value wins
 *   3. setLanguage() persists the chosen language to localStorage
 *   4. SSR-safe: no crash when window is unavailable (tested by mocking)
 */

import { render, screen, act, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import React, { useContext } from "react";
import { LanguageContext, LanguageProvider } from "./LanguageContext";
import type { SupportedLanguages } from "@/types/content";

// Helper: Consumer component to surface context values
function LanguageDisplay() {
  const { language, setLanguage } = useContext(LanguageContext);
  return (
    <div>
      <span data-testid="lang">{language}</span>
      <button onClick={() => setLanguage("en")}>Set EN</button>
      <button onClick={() => setLanguage("de")}>Set DE</button>
      <button onClick={() => setLanguage("pt")}>Set PT</button>
    </div>
  );
}

describe("LanguageProvider — localStorage persistence (T-FE-QUAL-07)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  // -------------------------------------------------------------------------
  // Scenario 1: First visit — no localStorage → falls back to navigator.language
  // -------------------------------------------------------------------------

  it("first visit with navigator.language='pt-BR' → language is 'pt'", async () => {
    localStorage.clear();
    Object.defineProperty(navigator, "language", {
      value: "pt-BR",
      configurable: true,
    });

    render(
      <LanguageProvider>
        <LanguageDisplay />
      </LanguageProvider>,
    );

    // Wait for async content load → children render.
    await waitFor(() => {
      expect(screen.getByTestId("lang").textContent).toBe("pt");
    });
  });

  it("first visit with navigator.language='en-US' → language is 'en'", async () => {
    localStorage.clear();
    Object.defineProperty(navigator, "language", {
      value: "en-US",
      configurable: true,
    });

    render(
      <LanguageProvider>
        <LanguageDisplay />
      </LanguageProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("lang").textContent).toBe("en");
    });
  });

  it("first visit with unknown navigator.language → falls back to 'pt'", async () => {
    localStorage.clear();
    Object.defineProperty(navigator, "language", {
      value: "ja-JP",
      configurable: true,
    });

    render(
      <LanguageProvider>
        <LanguageDisplay />
      </LanguageProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("lang").textContent).toBe("pt");
    });
  });

  // -------------------------------------------------------------------------
  // Scenario 2: Return visit — localStorage value wins over navigator.language
  // -------------------------------------------------------------------------

  it("return visit with localStorage['lang']='de' → language is 'de' regardless of navigator", async () => {
    localStorage.setItem("lang", "de");
    Object.defineProperty(navigator, "language", {
      value: "en-US",
      configurable: true,
    });

    render(
      <LanguageProvider>
        <LanguageDisplay />
      </LanguageProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("lang").textContent).toBe("de");
    });
  });

  it("return visit with localStorage['lang']='en' → language is 'en'", async () => {
    localStorage.setItem("lang", "en");

    render(
      <LanguageProvider>
        <LanguageDisplay />
      </LanguageProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("lang").textContent).toBe("en");
    });
  });

  // -------------------------------------------------------------------------
  // Scenario 3: setLanguage() persists to localStorage
  // -------------------------------------------------------------------------

  it("setLanguage('en') persists 'en' to localStorage", async () => {
    const user = userEvent.setup();
    localStorage.clear();

    render(
      <LanguageProvider>
        <LanguageDisplay />
      </LanguageProvider>,
    );

    // Wait for initial load before interacting.
    await waitFor(() => screen.getByRole("button", { name: "Set EN" }));

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Set EN" }));
    });

    await waitFor(() => {
      expect(localStorage.getItem("lang")).toBe("en");
      expect(screen.getByTestId("lang").textContent).toBe("en");
    });
  });

  it("setLanguage('de') persists 'de' to localStorage", async () => {
    const user = userEvent.setup();
    localStorage.clear();

    render(
      <LanguageProvider>
        <LanguageDisplay />
      </LanguageProvider>,
    );

    await waitFor(() => screen.getByRole("button", { name: "Set DE" }));

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Set DE" }));
    });

    await waitFor(() => {
      expect(localStorage.getItem("lang")).toBe("de");
    });
  });

  it("switching language updates localStorage (overwrite)", async () => {
    const user = userEvent.setup();
    localStorage.setItem("lang", "en");

    render(
      <LanguageProvider>
        <LanguageDisplay />
      </LanguageProvider>,
    );

    await waitFor(() => screen.getByRole("button", { name: "Set DE" }));

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Set DE" }));
    });

    await waitFor(() => {
      expect(localStorage.getItem("lang")).toBe("de");
    });
  });

  // -------------------------------------------------------------------------
  // Scenario 4: initialLanguage prop overrides both localStorage and navigator
  // -------------------------------------------------------------------------

  it("explicit initialLanguage prop overrides localStorage", async () => {
    localStorage.setItem("lang", "de");

    render(
      <LanguageProvider initialLanguage="en">
        <LanguageDisplay />
      </LanguageProvider>,
    );

    // initialLanguage prop is an explicit override — used as-is
    await waitFor(() => {
      expect(screen.getByTestId("lang").textContent).toBe("en");
    });
  });
});

// -------------------------------------------------------------------------
// SSR-safe guard: resolveInitialLanguage must not throw when localStorage
// is not accessible (e.g. in SSR or storage quota exceeded)
// -------------------------------------------------------------------------

describe("LanguageProvider — SSR window guard (T-FE-QUAL-07)", () => {
  it("does not throw when localStorage.getItem throws (e.g. SSR/quota)", async () => {
    const spy = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("localStorage unavailable");
      });

    expect(() => {
      render(
        <LanguageProvider>
          <LanguageDisplay />
        </LanguageProvider>,
      );
    }).not.toThrow();

    spy.mockRestore();
  });

  it("does not throw when localStorage.setItem throws (quota exceeded)", async () => {
    const user = userEvent.setup();
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });

    render(
      <LanguageProvider>
        <LanguageDisplay />
      </LanguageProvider>,
    );

    // Wait for initial load before interacting.
    await waitFor(() => screen.getByRole("button", { name: "Set EN" }));

    await expect(
      act(async () => {
        await user.click(screen.getByRole("button", { name: "Set EN" }));
      }),
    ).resolves.not.toThrow();

    spy.mockRestore();
  });
});

// -------------------------------------------------------------------------
// resolveInitialLanguage pure-function tests (exported for unit testing)
// -------------------------------------------------------------------------

describe("resolveInitialLanguage (T-FE-QUAL-07)", () => {
  it("is exported and returns a SupportedLanguages value", async () => {
    const { resolveInitialLanguage } = await import("./LanguageContext");
    const result = resolveInitialLanguage();
    const valid: SupportedLanguages[] = ["pt", "en", "de"];
    expect(valid).toContain(result);
  });
});

// -------------------------------------------------------------------------
// <html lang> follows the active language
// -------------------------------------------------------------------------

describe("LanguageProvider — document.documentElement.lang", () => {
  it("tracks setLanguage: en, then de, then pt", async () => {
    const user = userEvent.setup();
    localStorage.clear();
    document.documentElement.lang = "pt-BR";

    render(
      <LanguageProvider initialLanguage="pt">
        <LanguageDisplay />
      </LanguageProvider>,
    );
    await waitFor(() => screen.getByRole("button", { name: "Set EN" }));

    for (const [button, expected] of [
      ["Set EN", "en"],
      ["Set DE", "de"],
      ["Set PT", "pt"],
    ]) {
      await act(async () => {
        await user.click(screen.getByRole("button", { name: button }));
      });
      await waitFor(() => {
        expect(document.documentElement.lang.split("-")[0]).toBe(expected);
      });
    }
  });
});

// -------------------------------------------------------------------------
// A failed content load never blanks the site (AC3.1, AC3.2).
// Both failure shapes: a non-OK status, and status 200 with an HTML body
// (the CDN's fallback for a missing object).
// -------------------------------------------------------------------------

const FAILURES: Array<[string, () => Response]> = [
  ["status 404", () => new Response("not found", { status: 404 })],
  [
    "status 200 with an HTML body",
    () =>
      new Response("<!doctype html>", {
        status: 200,
        headers: { "Content-Type": "text/html" },
      }),
  ],
];

function ContentDisplay() {
  const { content } = useContext(LanguageContext);
  return <span data-testid="title">{content.header.title}</span>;
}

describe("LanguageProvider — failed loads (AC3.1, AC3.2)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it.each(FAILURES)(
    "first load, en.json %s → one English alert, no children (AC3.2)",
    async (_name, failure) => {
      vi.stubGlobal("fetch", () => Promise.resolve(failure()));

      render(
        <LanguageProvider initialLanguage="pt">
          <span data-testid="child">child</span>
        </LanguageProvider>,
      );

      const alert = await screen.findByRole("alert");
      expect(alert.textContent).toBe(
        "Could not load the site. Please reload the page.",
      );
      expect(alert.getAttribute("lang")).toBe("en");
      expect(screen.queryByTestId("child")).toBeNull();
    },
  );

  it.each(FAILURES)(
    "switch to de, de.json %s → language, storage, <html lang> and content unchanged (AC3.1)",
    async (_name, failure) => {
      const user = userEvent.setup();
      const setupFetch = globalThis.fetch;
      localStorage.setItem("lang", "pt");
      document.documentElement.lang = "pt-BR";

      render(
        <LanguageProvider initialLanguage="pt">
          <LanguageDisplay />
          <ContentDisplay />
        </LanguageProvider>,
      );
      await waitFor(() => screen.getByRole("button", { name: "Set DE" }));
      const before = screen.getByTestId("title").textContent;
      expect(before).toBe(
        "Engenheiro de Dados | Big Data | Azure | AWS | Databricks",
      );

      vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) =>
        input === "/content/de.json"
          ? Promise.resolve(failure())
          : setupFetch(input, init),
      );
      await act(async () => {
        await user.click(screen.getByRole("button", { name: "Set DE" }));
      });

      expect(screen.getByTestId("lang").textContent).toBe("pt");
      expect(localStorage.getItem("lang")).toBe("pt");
      expect(document.documentElement.lang).toBe("pt-BR");
      expect(screen.getByTestId("title").textContent).toBe(before);
    },
  );
});
