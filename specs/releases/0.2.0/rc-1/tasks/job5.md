# Job 5 — prose is declared in the schema (FR4)

Wave 2, waits on nothing. Paths are relative to the repo root. Tasks run serially, one tree each. Seam: PLAN §2.2 item 6. The published artifact is regenerated, never hand-edited.

| task | who | AC | `W:` | outcome |
|---|---|---|---|---|
| J5.T1 | sr | AC4.1 | `frontend/src/lib/contentSchemaExport.test.ts` | RED: exactly the 7 named distinct paths (11 nodes) carry `contentMediaType: "text/plain"` in the published schema; no `x-` key anywhere |
| J5.T2 | jr | AC4.1, AC4.2 | `frontend/src/lib/schemas/projects.ts`, `frontend/scripts/content-schema.mjs`, `frontend/public/schema/site-content.schema.json` | `PROSE` exported once; `.meta(PROSE)` on the 7 zod nodes; the artifact regenerated (11 annotated nodes) |

## Task notes

- **J5.T1.** One case in the existing `describe`, reading the file's `contract`. A walker yields one entry per node holding `contentMediaType`: object `properties` join with `.`, array `items` append `[]` (so `experiences[].roles[].responsibilities[]` is the string node under `items`), nested `properties` under `items` continue after `[]`, and every `oneOf` / `anyOf` branch is entered without adding a path segment (`projectsV2.list[]` is a `oneOf` of 3 kinds that carry `sections`, so the two section paths are reached 3 times each). Assert the sorted, de-duplicated paths `toEqual` the 7 literals of SPEC AC4.1, the raw entry count `toBe(11)`, every node's value is `"text/plain"`, and `JSON.stringify(contract)` holds no `"x-`. The existing cases stay unchanged (AC4.2). The commit is `test(J5.T1)`, body AC4.1. Red: the set is empty.
- **J5.T2.** In `projects.ts`: `export const PROSE = { contentMediaType: "text/plain" } as const;` and `.meta(PROSE)` on the section `body` (`:78`) and `code` (`:80`), placed on the string node before `.optional()` (`z.string().meta(PROSE).optional()`). In `content-schema.mjs`: import `PROSE` with the existing import line; `.meta(PROSE)` on `HighlightProjectSchema.body` (`:32`, after `.min(1)`), the string inside `responsibilities: z.array(…)` (`:41`), the certification `description` (`:69`) and `resume.short` and `resume.full` (`:103`, after `.min(1)`). One placement rule everywhere: on the string node, after its constraints, before `.optional()` (zod emits the keyword in either position, probed). Run `npm run schema:export` from `frontend/` and commit the regenerated artifact: its diff is exactly 11 added `"contentMediaType": "text/plain"` lines (plus separators) and nothing else, because the section `body` and `code` are inlined under the 3 `oneOf` project kinds that carry `sections`. `.meta` has no parsing effect: the three locales still validate (`contentSchemaExport.test.ts`, `resumeContent.test.ts`, `projects.test.ts`).

## Definition of done

- J5.T1: `npx vitest run src/lib/contentSchemaExport.test.ts` red on the new case only; `npm run typecheck` exits 0.
- J5.T2: `verify` exits 0; `npx vitest run src/lib` green; `npm run schema:check` exits 0. Sweep: `git grep -n '"x-' frontend/public/schema` prints nothing; `git grep -c contentMediaType frontend/public/schema/site-content.schema.json` prints `…site-content.schema.json:11` (7 distinct paths).
- Reviewer probe (scratch): drop one `.meta(PROSE)` and see the test red.
