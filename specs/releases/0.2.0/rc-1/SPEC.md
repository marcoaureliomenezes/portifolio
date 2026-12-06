# SPEC — Release: 0.2.0

**Status:** Approved
**Approved:** 2026-12-06, operator: "Aprovo (Recommended)"
**Release ID:** 0.2.0
**Owner:** dd-product-engineer
**Opened:** 2026-12-06
**Origin:** backlog:switch-restores-the-content-exclusion
**Demand:** the operator's words (2026-11-22, §1) carry FR1–FR4, FR2 also as the backlog entry above, whose `delivered` exit needs that Origin; FR5–FR7 from the 0.1.0 promote review and intake items 234 and 235.

---

## Bug window review

**Window:** the records resolved since 0.1.0 rc-8 was defined (2026-11-12T22:56:32Z, `specs/releases/_archive/0.1.0/_RELEASE.json`, `defined.ts`).
- `bugs.py status`: 0 open, and `BUGS.jsonl` is empty.
- The newest `closed_at` in `specs/bugs/_archive/bugs_histo.jsonl` (24 records) is 2026-11-08T00:16:23Z.
- `git log --since=2026-11-12T22:56:32Z -E --grep '^(fix|refactor)\(bugs\): '` prints nothing.

**0 records are in the window, so no fix needs judging and no REBUILD is proposed.**

The history of the units this candidate touches (`git log -E --grep '^(fix|refactor)\(bugs\): ' -- <unit>`):

| unit | history | reading |
|---|---|---|
| `frontend/scripts/build-blog.mjs` | four blog bugs, last REBUILD `75cd824` (0.1.0 rc-4) | No child bug after the last REBUILD. FR1 changes only its template (`index.html`); the unit is untouched. |
| `frontend/scripts/content-schema.mjs`, `export-content-schema.mjs` | `b3b14ff`, `c2ba6fc`, REBUILD `56128c4`; REBUILD `9101242` after `96fc100` | No child bug after either REBUILD. FR4 adds an annotation that has no runtime effect on parsing and needs no exporter branch. |
| `.github/workflows/deploy.yml` second syncs | no bug; `d11f20e` (0.1.0 rc-5, a feature commit) removed the `content/*` exclusion by ruling | The exclusion was dropped silently because no test pinned it. FR2 restores it and pins it. |
| `.github/workflows/ci.yml` | `67257ef`, `993011a` (`ci-never-runs-the-checks-develop-requires`) | Trigger fix; FR7 touches only the token scope. |
| `scripts/bootstrap-oidc.sh` | `c7540a5` (`terraform-workflow-cannot-plan-or-apply`) | It cut the script to the OIDC provider; FR6 only deletes text. |
| `frontend/src/workflowScripts.test.ts` | no bug commit; plain `git log`: `2cf839a` `test(J1.T1)`, `05a6fb3` `test(J1.T2)` (REBUILD on a parsed document), `2d83627` `test(J1.T5)` | No bug since the REBUILD. FR2 and FR7 add pins through its one parser, never a second reader. |

## 1. Problem

The operator's demand, 2026-11-22: "We need a management panel for all my applications. Portifolio is one of them. And we need analytics. Click analytics. map the use of our sites. Portifolio is the first one. And [the central panel] must be totally able to manage it, edit information on the portifolio without need a deploy on portifolio. And we need the analytics. Click analytics. And a dashboards delivered in this admin board panel." Goal text, 2026-11: "o portifolio deve funcionar e ser gerenciavel com o [painel central], bem como o analytics deve funcionar."

The central panel is now the publisher of this site's content: since 2026-12-06 its sync writes `content/<locale>.json` into the stage and prod buckets, and an edit published in its content store reached the prod `/content/de.json` in 11.7 s with no portfolio deploy (main thread's verification run, 2026-12-06). Four gaps remain on this side. Paths are relative to the repo root.

1. **No analytics.** No page loads the central panel's beacon, so the panel's 90-day report for this site is all zeros.
2. **A deploy reverts the panel.** Both deploy jobs' second sync (`.github/workflows/deploy.yml:90-97`, `:162-169`) uploads `dist/` with `--delete` and excludes only `assets/*` and `schema/*`, so every deploy overwrites what the panel published. The exclusion was dropped in 0.1.0 rc-5 until the switch (backlog `switch-restores-the-content-exclusion`); the switch happened on 2026-12-06.
3. **A failed content load blanks the site.** The content now changes outside the deploy, so a bad or missing locale file is a live risk. In `frontend/src/contexts/LanguageContext.tsx`:
   - `loadLocale` (`:221-229`) is try/finally with no catch, run as `void loadLocale(language)` from an effect (`:232-234`).
   - `setLanguage` (`:241-244`) persists and sets the language before its content loads.
   - The provider renders `null` while content is `null` (`:249-251`), and no error boundary exists in `frontend/src`.
   - A missing object comes back as the site's `index.html` with status 200 (the CloudFront 403/404 fallback, `terraform/modules/portfolio-static-site/cloudfront.tf:48-58`), so the code sees `res.json()` throw, not `!res.ok`.
   - Measured in a scratch test (as-is review, 2026-12-06): a failed switch to `de` leaves the language `de` over the previous locale's content, stores `de` in `localStorage` (so every later visit retries it), sets `<html lang="de">` and leaves 1 unhandled rejection; a non-JSON first load renders an empty page.
4. **The panel cannot tell prose from a label.** The published schema (`frontend/public/schema/site-content.schema.json`) types every text field as a plain string, so the panel's editor has no way to offer a multi-line field for a paragraph.

Three review findings ride along (0.1.0 promote review and intake items 234 and 235):

5. **The header brand is a literal** (`frontend/src/components/Header.tsx:19`), while the footer and the blog's RSS feed title read `siteChrome.footer.owner` (`frontend/src/components/layout/SiteLayout.tsx:33`, `frontend/scripts/build-blog.mjs:118`). The panel cannot change it.
6. **AWS literals sit in the public tree.**
   - `scripts/bootstrap-oidc.sh` already reads the account from the caller's identity (`:69`), but holds the account id in its header comment (`:8`) and an error echo (`:56`), and on seven lines cites `foundation/SPEC.md` or `infra-retomada/SPEC.md`, files that exist only under `specs-bkp/` (`:5,16,37,45,51,62,65`; never the string `specs-bkp`).
   - `frontend/tests/e2e/projects-cluster/a11y-projects.spec.ts:22-27` lists four real values (a distribution id, a hosted-zone id, a bucket name, the account id).
   - `specs-bkp/` (86 tracked files, no reader in any build, test, workflow or runtime path) holds the account id in 14 files and some id shape in 17.
   - The one shape-based decider of these strings is `REDACTION_RULES` (`frontend/scripts/check-i18n-parity.mjs:128-159`). It scans the content JSON only, it cannot be imported (the file calls `process.exit` at module scope), and it does not match the bucket literal of the a11y spec.
   - `specs/memory/product/infra/deploy-infrastructure.md:41` says no account id is written in the repo, which is false today.
7. **Two workflows run with the token's default scope.** `ci.yml` and `ci-weekly.yml` declare no `permissions`; `deploy.yml:10-12` and `terraform.yml:15-17` do.

## 2. Measurable Goals

| # | goal | today | target | source |
|---|---|---|---|---|
| 1 | built pages that load the beacon after the app's entry script | 0 of 5 | 5 of 5 | AC1.1 |
| 2 | prod page views in the panel's report for this site | 0 | > 0 after the promote | AC1.3 |
| 3 | deploy syncs that overwrite or delete panel-published content | 2 | 0 | AC2.1, AC2.2 |
| 4 | failed locale loads that blank the page, split language from content, or leave an unhandled rejection | all three | 0 | AC3.1–AC3.3 |
| 5 | content text fields the schema declares as prose | 0 | 7 paths | AC4.1 |
| 6 | header brand literals in code | 1 | 0 | AC5.1 |
| 7 | tracked files holding an account-id literal (lock files and the synthetic self-test fixture aside) | 16 | 0 | AC6.1–AC6.4 |
| 8 | real resource values in the a11y spec | 4 | 0 | AC6.2 |
| 9 | workflows without a top-level `permissions` key | 2 | 0 | AC7.1 |

## 3. Non-goals

Each item is OUT, with its reason:

- **A privacy or cookie notice.** The beacon sets no cookie and stores nothing on the device; the panel keeps aggregate counters only, no IP and no identifier. The open legal question is recorded as a backlog entry (§4 Closure), not answered here.
- **Blog posts, media binaries, the static `<head>` of `frontend/index.html` and the prerendered share-preview heads stay deploy-time.** They are files the build produces; moving any of them to the panel is its own release (backlog entries at closure). Text that points at media already in the bucket is editable through the panel today.
- **`frontend/public/content/*.json` stays in the repo** as the development and test seed and the build-time source of the prerendered heads. Production no longer serves it.
- **No runtime schema validation and no fallback locale file.** The panel's write-side schema check stays the guard of what it publishes; FR3 only keeps a failure visible and contained.
- **No panel change.** The prose annotation (FR4) is inert until the panel maps it, in the panel's own release; the panel already compiles the annotated schema (§5).
- **No stage-specific beacon switch.** On the stage host the beacon posts and the panel's ingest answers 403, since stage is not among the site's analytics hosts; nothing is counted.
- **No rewrite of published history.** The values removed by FR6 stay in the repo's published history; that is accepted.
- **No new gate, CI job, `verify:` step, merge check, dependency or CSP.**

## 4. Requirements

Domain names: the beacon (the central panel's `beacon.js`), the shell (`frontend/index.html`), the deploy syncs (the second `aws s3 sync` of each deploy job), the pin test (`frontend/src/workflowScripts.test.ts`), the provider (`LanguageProvider`, `frontend/src/contexts/LanguageContext.tsx`), the content schema (`frontend/scripts/content-schema.mjs` with `frontend/src/lib/schemas/projects.ts`), the export test (`frontend/src/lib/contentSchemaExport.test.ts`), the redaction rules (`REDACTION_RULES`), the parity check (`frontend/scripts/check-i18n-parity.mjs`). Paths below are relative to `frontend/` unless they start with `.github/`, `scripts/`, `specs` or `terraform/`.

**Wave ranking:**

1. Law, skills, dev loop: FR7 (workflow token scope) and FR6 (no AWS literal in the tree).
2. Shared foundation: FR2 (what a deploy writes), FR3 (the provider every page renders under), FR4 (the content contract).
3. Features and bugs: FR1 (the beacon) and FR5 (the header brand).
4. Promote-facing: AC1.3 and AC2.2, the main thread's live checks after the promote.

FR2 and FR7 both write the pin test: one job, or an edge between their jobs. Every other FR's write set is disjoint.

### FR1 — the beacon

- **AC1.1** The shell holds exactly one `<script defer src="https://admin.marco-menezes.com/beacon.js" data-site="portifolio"></script>`, placed at the end of `<body>`, after the app's entry script (`<script type="module" src="/src/main.tsx">`). Deferred and module scripts execute in one queue, in document order, and the build moves the entry to the end of `<head>`: the entry runs first and the app never waits on the central panel's host, while a tag in `<head>` would hold the first render until the beacon loads or fails (scratch builds, 2026-12-06). Every page the build derives from the shell carries the tag, the prerendered project and post pages included. Test: integration, in process: `buildBlog` over the committed `index.html` (the seam of `src/lib/blogPages.test.ts`) yields the 4 project pages and the fixture post pages (`blog/proving-post`, `blog/second-post`), each holding the tag exactly once, after the entry script. No unit test reads `dist/`; the reviewer greps the 5 `index.html` files of a fresh `npm run build` and finds it once in each, after the module script.
- **AC1.2** The tag changes no gated outcome while the central panel's host answers. On `localhost`, `*.localhost`, `127.0.0.1` and `[::1]`, where every E2E and Lighthouse run serves the site, the beacon sends nothing; its one request there is the fetch of its own script from that host. Test: the existing CI on the rc PR, the smoke E2E and the Lighthouse floors (home performance 0.85, the three project pages 0.9) green with the tag. Measured with the tag in `<head>` (scratch builds, 2026-12-06): the 13 tests of `theme-first-paint`, `role-collapsible`, `i18n-projects` and `home` pass; over three runs home read 0.95 at worst, the three project pages 1. The rc PR's run proves the final one.
- **AC1.3** *Live check, main thread,* after the prod deploy of the promote: a page view from a real browser on the prod host makes the panel's report for this site non-zero. Its evidence (date and count) goes in a `_RELEASE.json` note.

### FR2 — a deploy never overwrites panel content

- **AC2.1** Both deploy syncs exclude `content/*`, so they neither upload `dist/content/*` nor delete the bucket's `content/` objects. The pin test selects every `run:` script of `deploy.yml` that runs `aws s3 sync` with `--delete` and is not narrowed by `--exclude "*"`, asserts there are exactly 2, and asserts each holds `--exclude "content/*"`, read through its one parsed reader. The first sync of each job is narrowed to `assets/*` (`deploy.yml:81-88`, `:153-160`) and gets no line. Test: unit. The reviewer removes the line from either job and sees red.
- **AC2.2** *Live check, main thread,* at the promote: an edit published in the panel before the prod deploy is still served at the prod `/content/<locale>.json` after it, then reverted.

### FR3 — a failed content load never blanks the site

- **AC3.1** A switch to a locale whose load fails changes nothing: the language, the content, `<html lang>` and the stored language all stay those of the last good locale, and no rejection goes unhandled. The provider loads first and commits the language, the content and the stored language together only on success. Test: unit, in `src/contexts/LanguageContext.test.tsx`, for both failure shapes: a non-OK status, and status 200 with a non-JSON body.
- **AC3.2** A failed first load renders one plain error message instead of an empty page, and no rejection goes unhandled. The message is one English literal in the source, since no content has loaded, and its element declares `lang="en"`, since `<html lang>` already holds the chosen locale then. Test: unit, both failure shapes.
- **AC3.3** One error boundary at the root of `App`'s tree catches a render throw and shows the same plain error state instead of an empty page. It is the only class component in `src` and needs no dependency. Test: unit, a child that throws.

### FR4 — prose is declared in the published schema

- **AC4.1** The content schema annotates exactly these 7 string paths with the JSON Schema 2020-12 content-vocabulary keyword `contentMediaType: "text/plain"` (each holds a newline or more than 200 characters in a committed locale; `alt` texts stay one line): `resume.short`, `resume.full`, `experiences[].roles[].highlightProject.body`, `experiences[].roles[].responsibilities[]`, `certifications[].description`, `projectsV2.list[].sections[].body`, `projectsV2.list[].sections[].code`. No other node carries the keyword, and no custom `x-` keyword is added. The published schema is regenerated by `npm run schema:export`. The two section paths repeat under the 3 project kinds that carry `sections` (`projectsV2.list[]` is a `oneOf`): 11 annotated nodes, 7 distinct paths. Test: unit, the export test names the 7 distinct paths and the literal value, and asserts no other node carries it.
- **AC4.2** Nothing else changes: the three locales still validate against the schema, the export equals a fresh export, and the export test's Studio-mapping case holds unchanged. Test: unit, the existing export and locale-parse tests.

### FR5 — the header brand comes from content

- **AC5.1** The header renders `siteChrome.footer.owner` from the active content; the literal at `Header.tsx:19` goes. Test: unit, the header rendered with a content whose owner differs from the committed one shows that owner. The literal assert at `src/components/header/Header.test.tsx:46` stays unchanged: all three locales hold the same owner, so it passes before and after the change.

### FR6 — no AWS literal in the tree

- **AC6.1** `scripts/bootstrap-oidc.sh` holds no account-id literal and no citation of a file under `specs-bkp/` (the seven `foundation/SPEC.md` and `infra-retomada/SPEC.md` citations); it still reads the account from the caller's identity at run time. Test: no automated test, since the script runs only by hand in CloudShell (`AGENTS.md`: no local AWS); AC6.4 covers its literals.
- **AC6.2** The redaction rules leave the parity check for one module, `scripts/redaction-rules.mjs`, the one home of the id shapes (account id, distribution id, hosted-zone id, bucket name), which the parity check and the a11y spec both import. The a11y spec's literal list (`FORBIDDEN_STRINGS`) goes. The deleted `not.toContain(value)` caught each value in any context, while the parity check's word boundaries and prose exclusions miss an id next to `-`, `_`, `/` or `.`; so PC-E2E-31 applies the shapes to its four routes' page content with no boundary and no context exclusion. Content holding a deleted value in any context still fails, and so does any other id of those shapes: no assert is loosened. The parity check keeps its exclusions, output and self-test, and `check:i18n-projects` exits 0 on the committed content. No rule spells a complete id or resource name. Measured (scratch build, 2026-12-06): so applied, they match nothing in the four routes' rendered HTML. Test: unit (`src/lib/awsLiterals.test.ts`: each shape, as PC-E2E-31 applies it, matches a synthetic id alone and in context and misses normal prose; `src/lib/homeParity.test.ts` re-run unchanged) and E2E (PC-E2E-31, weekly run). The reviewer runs the shapes that way over the four values read from `git show <base>:frontend/tests/e2e/projects-cluster/a11y-projects.spec.ts`, in a scratch file outside the tree, alone and as `x-<v>`, `_<v>`, `<v>_`, `/<v>/`, `<v>.x`, `9<v>9`: every one matches. Replacing the literal list is a `test(` commit naming the main thread's ruling, which this SPEC's approval grants.
- **AC6.3** `specs-bkp/` is deleted (86 tracked files). Test: no test, a deletion with no reader; the reviewer finds `git ls-files specs-bkp` empty and `git grep -l specs-bkp -- . ':!specs/releases/_archive' ':!specs/releases/0.2.0' ':!specs/memory/product'` empty. `specs/memory/product` (the `legacy-specs` atom, its catalog and index rows) leaves the exclusion after the closure's memory pass.
- **AC6.4** One test applies the redaction rules' account-id rule to every text file git tracks, lock files aside, and finds no match but the parity check's synthetic self-test fixture, excepted by its value. It resolves the repo root from its own file location, never the working directory. Test: unit; its measured run time is stated in the PLAN and the hand-back against `verify`'s 70.0 s (as-is review, 2026-12-06). The reviewer puts a fake 12-digit number in a scratch tracked file and sees red.

### FR7 — CI declares least privilege

- **AC7.1** `ci.yml` and `ci-weekly.yml` declare a top-level `permissions: contents: read`. The pin test asserts that every workflow file declares a top-level `permissions` key, and that those two declare exactly `contents: read`, through the same parsed reader. Test: unit. The reviewer deletes the key from either file and sees red.

### FR8 — the gate

- **AC8.1** The repo's `verify:` line exits 0, unchanged, on every job merge and on the rc PR head (70.0 s, 960 tests in 60 files, as-is review). Every CI job on the rc PR is green, which proves no `ci.yml` job needs more than `contents: read`. `ci-weekly.yml` (schedule, dispatch) does not run on the PR: it uses only actions `ci.yml` uses and no token-reading step, and its first run after the change proves it. Test: the existing suite plus this rc's tests.

### Replaces

- The deploy syncs' upload of `dist/content/*` over the bucket's content and their deletion of panel-written keys (AC2.1).
- The effect-driven locale load, the language and storage flip before the load, the empty render on a failed first load, and the unhandled rejection (AC3.1, AC3.2).
- The header's literal brand (AC5.1).
- The redaction rules' home inside the parity check, and the a11y spec's literal list (AC6.2).
- The account-id literals and the `specs-bkp` references in `scripts/bootstrap-oidc.sh` (AC6.1).
- `specs-bkp/` and, at closure, the `legacy-specs` atom (AC6.3).
- The token's default scope in `ci.yml` and `ci-weekly.yml` (AC7.1).

### Closure

The closure owes these, in the product engineer's memory pass and backlog curation:

- **Memory:** `deploy-infrastructure` (`:41` corrected; the syncs leave `content/*` to the panel, replacing `:70-76`), `content-contract` (the prose annotation), `site-chrome` (the beacon tag, the header brand, the failed-load state), `e2e-suite` (PC-E2E-31 on the shared rules); the `legacy-specs` atom deleted with its catalog and index rows regenerated; `memory.py drift` lists no uncovered unit.
- **Backlog exit:** `switch-restores-the-content-exclusion`, `delivered`.
- **Backlog entries**, nine, each citing this SPEC's approval as its provenance:
  1. the `/blog/` and `/projetos` index routes get a prerendered static head;
  2. the IAM header pin's reach (top-level `.tf` files and canonical spacing only; CI's `terraform fmt` never reaches `modules/`);
  3. the twelve `process.cwd()` file reads in the `src` tests;
  4. the module's S3 object-ownership control;
  5. stale memory lines found by intake 225;
  6. the privacy or cookie notice, as the operator's open legal question;
  7. blog posts published through the panel;
  8. media binaries published through the panel;
  9. the static head and the prerendered share-preview heads following panel edits.

## 5. Constraints and risks

**Order and waits:**

1. This candidate runs; FR2 reaches stage with the work → integration merge (the stage deploy runs on `develop`) and prod with the promote (on `main`), each with the exclusion already in its workflow.
2. The panel is already the publisher and both buckets hold its content, so FR2 opens no window where neither side writes `content/`.
3. FR4 waits on nothing: the panel's two compile sites use Ajv 8.20 with `strict: false`, and the keyword compiles under `strict: true` too (it is part of the draft's content vocabulary); the panel's own `compile()` and Studio mapping accept the annotated export, and the Studio definitions are identical with and without it (as-is review probes, 2026-12-06).
4. After the promote's prod deploy, the main thread runs AC1.3 and AC2.2.

| risk | answer |
|---|---|
| A deploy runs before FR2 reaches its branch and reverts the panel. | No deploy is planned before the work → integration merge; a hotfix deploy in between would need the panel's next publish, which restores the content. |
| A fresh or emptied bucket has no `content/`. | After FR2 only the panel writes it; both buckets are seeded today. A new environment needs the panel's first publish before it serves. |
| The beacon slows a page under its Lighthouse floor. | It is `defer`, 3 KB, and runs after the app's entry; measured per AC1.2 against 0.85 and 0.9. |
| The central panel's host is slow or unreachable, from CI or from a visitor's network. | The app never waits on it, but the `load` event waits for the fetch and a failed fetch is a console error: a CI run can go red on a page-load wait, ROLE-04 (weekly, zero console errors) or Lighthouse best-practices. Accepted as a host outage; stubbing `beacon.js` in the zero-console-error specs goes to the main thread's intake. |
| The 403 on stage surfaces as a console error in a test. | No CI test targets stage (`E2E_BASE_URL` is set by no workflow); on local hosts the beacon makes no request beyond its own script fetch. |
| The first page view of a visit reports the shell's static `pt-BR`. | The beacon reads `<html lang>` when it executes, right after the app's entry has run; the provider sets `<html lang>` in a mount effect (`LanguageContext.tsx:237-239`), which may not have run yet. Code reading, not measured; routed to the main thread's intake, not fixed here. |
| A shared bucket-name rule flags the committed content or a rendered page. | The current rules match nothing on the rendered HTML of 6 routes of the current build; AC6.2 keeps `check:i18n-projects` at exit 0. |
| The tree scan grows `verify`. | One read of the tracked text files in process; AC6.4 states its measured cost. |

## 6. Open questions

None for the operator beyond approving this SPEC. The approval grants the test change of AC6.2 and the deletion of AC6.3.
