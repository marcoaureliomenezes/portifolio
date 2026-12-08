import { describe, it, expect, vi, beforeEach } from "vitest";

// Boundaries only: createRoot schedules the render (never commits inside the
// entry's evaluation) and App is the tree it would render.
vi.mock("react-dom/client", () => ({
  createRoot: () => ({ render: () => undefined }),
}));
vi.mock("./App.tsx", () => ({ default: () => null }));

async function langAfterEntry(stored: string | null, navLang?: string) {
  vi.resetModules();
  localStorage.clear();
  if (stored) localStorage.setItem("lang", stored);
  if (navLang) {
    Object.defineProperty(navigator, "language", { value: navLang, configurable: true });
  }
  document.documentElement.lang = "pt-BR";
  await import("./main.tsx");
  return document.documentElement.lang;
}

describe("entry module: <html lang> on first evaluation", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
  });

  it("stored en -> en", async () => {
    expect(await langAfterEntry("en")).toBe("en");
  });

  it("stored de -> de", async () => {
    expect(await langAfterEntry("de")).toBe("de");
  });

  it("stored pt -> pt-BR", async () => {
    expect(await langAfterEntry("pt")).toBe("pt-BR");
  });

  it("nothing stored, browser en-US -> en", async () => {
    expect(await langAfterEntry(null, "en-US")).toBe("en");
  });

  it("nothing stored, browser fr-FR -> the default, pt-BR", async () => {
    expect(await langAfterEntry(null, "fr-FR")).toBe("pt-BR");
  });
});
