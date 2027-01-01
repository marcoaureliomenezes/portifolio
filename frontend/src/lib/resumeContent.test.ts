import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const content = (l: string) =>
  JSON.parse(readFileSync(join(resolve(__dirname, "../.."), `public/content/${l}.json`), "utf8"));

const LOCALES = ["pt", "en", "de"] as const;

const MINOR = [
  "Colégio Técnico Inconfidentes Álvares Maciel",
  "Universidade Federal de Ouro Preto",
  "Analógica Instrumentação e Controle",
];
const german = { pt: "Curso de Alemão", en: "German course", de: "Deutschkurs" };
const certNames = (l: (typeof LOCALES)[number]) => [
  "AWS AI Practitioner",
  "AWS Solutions Architect",
  "Databricks Data Engineer",
  "AWS Data Engineer",
  german[l],
  "Spark Developer",
  "AWS Cloud Practitioner",
  "Apache Airflow",
  "Azure Data Engineer",
  "Azure",
  "Santander Data Engineer",
];
const SKILL_IDS = [
  "programming-languages",
  "cloud-providers",
  "on-premises-data-technologies",
  "ai-modern-tooling",
  "devops-technologies",
  "languages",
];
const ONPREM_TITLE = { pt: "Plataformas de dados", en: "Data platforms", de: "Datenplattformen" };
const LANGUAGE_LEVELS = {
  pt: ["Português (nativo)", "Inglês (B2)", "Alemão (B1)"],
  en: ["Portuguese (native)", "English (B2)", "German (B1)"],
  de: ["Portugiesisch (Muttersprache)", "Englisch (B2)", "Deutsch (B1)"],
};

const FLAT = {
  pt: {
    earlierLabel: "Antes",
    detailsOpen: "Ver detalhes",
    detailsClose: "Ocultar detalhes",
    storyOpen: "Ler mais",
    storyClose: "Ler menos",
    impactLabel: "Resultados",
    seeAllProjects: "Ver todos",
  },
  en: {
    earlierLabel: "Earlier",
    detailsOpen: "Show details",
    detailsClose: "Hide details",
    storyOpen: "Read more",
    storyClose: "Read less",
    impactLabel: "Results",
    seeAllProjects: "See all",
  },
  de: {
    earlierLabel: "Früher",
    detailsOpen: "Details anzeigen",
    detailsClose: "Details ausblenden",
    storyOpen: "Mehr lesen",
    storyClose: "Weniger lesen",
    impactLabel: "Ergebnisse",
    seeAllProjects: "Alle ansehen",
  },
};
const CERTS_SUFFIX = { pt: "certificações", en: "certifications", de: "Zertifizierungen" };
const FOOTER = {
  pt: { label: "Rodapé do site", owner: "Marco Menezes", email: "E-mail", linkedin: "LinkedIn", github: "GitHub" },
  en: { label: "Site footer", owner: "Marco Menezes", email: "Email", linkedin: "LinkedIn", github: "GitHub" },
  de: { label: "Fußzeile", owner: "Marco Menezes", email: "E-Mail", linkedin: "LinkedIn", github: "GitHub" },
};

const DEAD_KEYS = [
  "nowPanel",
  "heroStats",
  "clouds",
  "seeProjects",
  "seeExperience",
  "careerProgression",
  "roleSingular",
  "rolePlural",
  "certSingular",
  "certPlural",
  "viewCredential",
  "validUntil",
  "issuerLabel",
  "seeMore",
  "seeLess",
  "viewLarger",
];

const hasKey = (v: unknown, key: string): boolean =>
  Array.isArray(v)
    ? v.some((x) => hasKey(x, key))
    : v !== null && typeof v === "object"
      ? Object.entries(v).some(([k, x]) => k === key || hasKey(x, key))
      : false;

describe.each(LOCALES)("resume content — %s", (l) => {
  const d = content(l);

  it("lists Trie Engenharia as main and the three earlier roles as minor, in order", () => {
    const trie = d.experiences.find((e: { company: string }) => e.company === "Trie Engenharia");
    expect(trie.type).toBe("main");
    expect(
      d.experiences.filter((e: { type: string }) => e.type === "minor").map((e: { company: string }) => e.company),
    ).toEqual(MINOR);
  });

  it("orders certifications newest first, without the level in the name, priority = position", () => {
    expect(d.certifications.map((c: { name: string }) => c.name)).toEqual(certNames(l));
    expect(d.certifications.map((c: { priority: number }) => c.priority)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it("orders skill rows by id and renames the on-premises row", () => {
    expect(d.skills.map((s: { id: string }) => s.id)).toEqual(SKILL_IDS);
    expect(d.skills.find((s: { id: string }) => s.id === "on-premises-data-technologies").title).toBe(ONPREM_TITLE[l]);
  });

  it("holds the English and German levels in the languages row", () => {
    expect(d.skills.find((s: { id: string }) => s.id === "languages").skills).toEqual(LANGUAGE_LEVELS[l]);
  });

  it("carries the new flat keys, the certs suffix and the footer words", () => {
    expect(d).toMatchObject(FLAT[l]);
    expect(d.heroStatsSuffix.certs).toBe(CERTS_SUFFIX[l]);
    expect(d.siteChrome.footer).toEqual(FOOTER[l]);
  });

  it("holds no achievements key at any depth", () => {
    expect(hasKey(d, "achievements")).toBe(false);
  });

  it.each(DEAD_KEYS)("holds no %s key at any depth", (key) => {
    expect(hasKey(d, key)).toBe(false);
  });
});
