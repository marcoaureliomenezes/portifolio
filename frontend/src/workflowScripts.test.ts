import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parseDocument } from "yaml";

const dir = resolve(__dirname, "../../.github/workflows");
const files = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f));

type Script = { label: string; text: string };

function walk(node: unknown, path: string[], file: string, out: Script[]): void {
  if (Array.isArray(node)) {
    node.forEach((v, i) => walk(v, [...path, `${i}${(v as { name?: unknown })?.name ? ` ${(v as { name: unknown }).name}` : ""}`], file, out));
  } else if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      if (k === "run" && typeof v === "string") {
        out.push({ label: `${file}:${path.join("/")}`, text: v });
      } else {
        walk(v, [...path, k], file, out);
      }
    }
  }
}

function load(file: string): Record<string, unknown> {
  const doc = parseDocument(readFileSync(resolve(dir, file), "utf8"));
  expect(doc.errors).toEqual([]);
  return doc.toJS();
}

function scripts(file: string): Script[] {
  const out: Script[] = [];
  walk(load(file), [], file, out);
  return out;
}

describe("workflow run: scripts", () => {
  it("the listing holds at least one file", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)("%s parses and yields at least one script", (file) => {
    expect(scripts(file).length).toBeGreaterThan(0);
  });

  it("hold no ${{ }} expression", () => {
    const hits = files.flatMap(scripts).filter((s) => s.text.includes("${{")).map((s) => s.label);
    expect(hits).toEqual([]);
  });

  it.each(files)("%s declares top-level permissions", (file) => {
    expect(load(file)).toHaveProperty("permissions");
  });

  it("ci.yml and ci-weekly.yml hold exactly contents: read", () => {
    expect(load("ci.yml").permissions).toEqual({ contents: "read" });
    expect(load("ci-weekly.yml").permissions).toEqual({ contents: "read" });
  });

  it("every deploy.yml sync that deletes and is not narrowed to assets excludes content/*", () => {
    const syncs = scripts("deploy.yml").filter(
      (s) => s.text.includes("aws s3 sync") && s.text.includes("--delete") && !s.text.includes('--exclude "*"'),
    );
    expect(syncs).toHaveLength(2);
    expect(syncs.filter((s) => !s.text.includes('--exclude "content/*"')).map((s) => s.label)).toEqual([]);
  });
});
