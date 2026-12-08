import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM, no declaration file
import { REDACTION_RULES } from "../../scripts/redaction-rules.mjs";

type Rule = { name: string; shape: RegExp };
const shapeOf = (name: string): RegExp => {
  const rule = (REDACTION_RULES as Rule[]).find((r) => r.name === name);
  if (!rule) throw new Error(`no rule named ${name}`);
  return rule.shape;
};

describe("redaction shapes", () => {
  // Synthetic values, assembled from parts so this file holds no complete id.
  const kinds: [string, string, string][] = [
    ["CloudFront distribution ID", "distribution", "E" + "A".repeat(13)],
    ["Route53 hosted zone ID", "hosted zone", "Z" + "B".repeat(14)],
    ["AWS account ID", "account", ["1234", "5678", "9012"].join("")],
    ["S3 bucket name (environment-prefixed)", "stage bucket", "stage-" + "example" + "-owner"],
    ["S3 bucket name (environment-prefixed)", "prod bucket", "prod-" + "example" + "-owner"],
    ["S3 bucket name", "purpose-suffix bucket", "sample-site-" + "assets"],
  ];
  const contexts: [string, (v: string) => string][] = [
    ["alone", (v) => v],
    ["after a hyphen", (v) => `x-${v}`],
    ["after an underscore", (v) => `_${v}`],
    ["before an underscore", (v) => `${v}_`],
    ["between slashes", (v) => `/${v}/`],
    ["before a dot", (v) => `${v}.x`],
    ["between digits", (v) => `9${v}9`],
  ];

  for (const [name, label, value] of kinds) {
    for (const [where, wrap] of contexts) {
      it(`${label} shape matches ${where}`, () => {
        expect(shapeOf(name).test(wrap(value))).toBe(true);
      });
    }
  }

  const prose = [
    "spec-driven development",
    "React 18 + Vite 7 + TypeScript 5.5",
    "product-ready-build",
    "pre-stage-gate",
  ];
  for (const text of prose) {
    it(`no shape matches the prose "${text}"`, () => {
      const hits = (REDACTION_RULES as Rule[]).filter((r) => r.shape.test(text)).map((r) => r.name);
      expect(hits).toEqual([]);
    });
  }
});

describe("tracked files hold no account id", () => {
  const root = resolve(__dirname, "../../..");
  const rule = (REDACTION_RULES as { name: string; pattern: RegExp }[]).find((r) => r.name === "AWS account ID");
  if (!rule) throw new Error("no rule named AWS account ID");
  const fixture = ["1234", "5678", "9012"].join("");

  it("only the parity self-test fixture matches", () => {
    const files = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
    const hits: string[] = [];
    for (const file of files) {
      if (basename(file) === "package-lock.json") continue;
      const bytes = readFileSync(resolve(root, file));
      if (bytes.includes(0)) continue;
      const found = [...bytes.toString("utf8").matchAll(new RegExp(rule.pattern.source, "g"))];
      if (found.some((m) => m[0] !== fixture)) hits.push(file);
    }
    expect(hits).toEqual([]);
  });
});
