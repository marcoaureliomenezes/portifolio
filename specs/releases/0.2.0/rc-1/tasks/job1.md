# Job 1 — CI least privilege (FR7)

Wave 1, waits on nothing. Paths are relative to the repo root. Tasks run serially, one tree each, in row order (PLAN §2.1). Seam: PLAN §2.2 item 11.

| task | who | AC | `W:` | outcome |
|---|---|---|---|---|
| J1.T1 | sr | AC7.1 | `frontend/src/workflowScripts.test.ts` | RED: one shared `load(file)` returns the parsed document; the pin asserts every workflow file has a top-level `permissions` key and `ci.yml`, `ci-weekly.yml` hold exactly `{ contents: "read" }` |
| J1.T2 | jr | AC7.1 | `.github/workflows/ci.yml`, `.github/workflows/ci-weekly.yml` | each file declares top-level `permissions:` with `contents: read` |

## Task notes

- **J1.T1.** Refactor, do not duplicate: `load(file)` does the `parseDocument`, the `expect(doc.errors).toEqual([])` and returns `doc.toJS()`; the existing `scripts(file)` calls it. New cases: `it.each(files)("%s declares top-level permissions")` expecting `toHaveProperty("permissions")`, and one case expecting `load("ci.yml").permissions` and `load("ci-weekly.yml").permissions` `toEqual({ contents: "read" })`. The commit is `test(J1.T1)`, body names AC7.1. Red today in exactly 3 tests: the per-file labels `ci.yml` and `ci-weekly.yml`, and the exact-value case (`permissions` is `undefined` in both); the `deploy.yml` and `terraform.yml` labels pass (they hold theirs). The existing cases stay unchanged and green.
- **J1.T2.** After the `on:` block, before `env:` in both files, add the two lines `permissions:` / `  contents: read` (top level, two-space indent). Nothing else changes. If a CI job later proves it needs more, that is a finding, not a widening.

## Definition of done

- J1.T1: `npx vitest run src/workflowScripts.test.ts` from `frontend/` is red on those 3 tests only; `npm run typecheck` exits 0.
- J1.T2: `npm --prefix frontend run verify` exits 0; `npx vitest run src/workflowScripts.test.ts src/terraformWorkflow.test.ts src/deployRolePolicy.test.ts` green. Sweep: `grep -c '^permissions:' .github/workflows/*.yml` prints 1 for each of the four files.
- Reviewer probe (scratch, outside the tree): delete the key from either file and see the pin red.
