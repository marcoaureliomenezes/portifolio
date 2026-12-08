# Job 3 — a deploy never overwrites panel content (FR2)

Wave 2, waits on Job 1 (both write `frontend/src/workflowScripts.test.ts`; start from a `wt-main` that holds Job 1's merge). Paths are relative to the repo root. Tasks run serially, one tree each. Seam: PLAN §2.2 items 3 and 11.

| task | who | AC | `W:` | outcome |
|---|---|---|---|---|
| J3.T1 | sr | AC2.1 | `frontend/src/workflowScripts.test.ts` | RED: every `deploy.yml` script that runs `aws s3 sync` with `--delete` and not `--exclude "*"` holds `--exclude "content/*"`; the selection has exactly 2 members |
| J3.T2 | jr | AC2.1 | `.github/workflows/deploy.yml` | both "Sync everything else to S3 (no-cache)" steps carry `--exclude "content/*" \` |

## Task notes

- **J3.T1.** Read through `scripts("deploy.yml")` (Job 1's `load`); never a second parse. One case: `const syncs = scripts("deploy.yml").filter(s => s.text.includes("aws s3 sync") && s.text.includes("--delete") && !s.text.includes('--exclude "*"'))`; `expect(syncs).toHaveLength(2)`; `expect(syncs.filter(s => !s.text.includes('--exclude "content/*"')).map(s => s.label)).toEqual([])`. The selection excludes the assets-only sync because it is narrowed by `--exclude "*"` and cannot touch `content/` (SPEC AC2.1). The commit is `test(J3.T1)`, body AC2.1. Red today: the failing labels are the two "Sync everything else" steps, `deploy.yml:jobs/…`.
- **J3.T2.** Add `            --exclude "content/*" \` directly after the `--exclude "schema/*" \` line in both steps (today `:96` and `:168`). The first sync of each job, the schema upload, the route-object upload and the invalidation are not touched. Evidence: `git diff` shows exactly two added lines; `grep -c 'exclude "content/\*"' .github/workflows/deploy.yml` prints 2.

## Definition of done

- J3.T1: `npx vitest run src/workflowScripts.test.ts` red on the two labels only; `npm run typecheck` exits 0.
- J3.T2: `npm --prefix frontend run verify` exits 0; `npx vitest run src/workflowScripts.test.ts src/terraformWorkflow.test.ts src/deployRolePolicy.test.ts` green. No live run, no AWS.
- Reviewer probe (scratch): remove the line from either job and see the pin red. The live check is the main thread's (PLAN §2.5).
