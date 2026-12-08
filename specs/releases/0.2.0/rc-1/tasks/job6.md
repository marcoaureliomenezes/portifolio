# Job 6 — the beacon (FR1)

Wave 3, waits on nothing inside its wave. Paths are relative to the repo root. Tasks run serially, one tree each. Seams: PLAN §2.2 items 1 and 2.

| task | who | AC | `W:` | outcome |
|---|---|---|---|---|
| J6.T1 | sr | AC1.1 | `frontend/src/lib/blogPages.test.ts` | RED: the template, each of the 4 project pages and each of the 2 fixture post pages `buildBlog` derives hold the beacon tag exactly once, after the module script |
| J6.T2 | jr | AC1.1 | `frontend/index.html` | the one line, at the end of `<body>`, after the module script |

## Task notes

- **J6.T1.** Reuse the file's `template` constant and its `build`/`read`/`projects` helpers (the two `describe`s that already run `buildBlog` over the fixtures): one `it` for the template, an `it.each` over `projects.map(p => p.slug)` reading `projetos/<slug>/index.html`, and an `it.each` over `["proving-post", "second-post"]` reading `blog/<slug>/index.html`. The expected tag is a literal string `<script defer src="https://admin.marco-menezes.com/beacon.js" data-site="portifolio"></script>`; the count is `html.split(tag).length - 1` `toBe(1)`, and `html.indexOf(tag)` is greater than `html.indexOf('<script type="module"')` (the app's entry runs first, SPEC AC1.1). Each built page needs a `dist` from `buildBlog`: add the cases inside the existing two `describe`s or share their `dist`, never a third build. The commit is `test(J6.T1)`, body AC1.1. Red: count 0.
- **J6.T2.** Insert the exact line, four-space indent, directly after the line `<script type="module" src="/src/main.tsx"></script>` and before `</body>`. Nothing else in the file changes. Evidence: `git diff` is one added line; `npm run build` then `grep -c 'beacon.js' dist/index.html dist/projetos/*/index.html` prints 1 for each of the 5 files, and `grep -n 'type="module"\|beacon.js' dist/index.html` lists the module script before the beacon. The beacon is never fetched by a test or by the task.
- **AC1.2 has no task:** E2E and Lighthouse are the existing CI on the rc PR (PLAN §2.2 item 2), which also proves the end-of-`<body>` placement against the 0.85 and 0.9 floors; no spec, config or `lighthouserc.json` edit is in `W:`.

## Definition of done

- J6.T1: `npx vitest run src/lib/blogPages.test.ts` red on the new cases only; `npm run typecheck` exits 0.
- J6.T2: `npm --prefix frontend run verify` exits 0; `npx vitest run src/lib` green; the 5-file grep above.
- Reviewer probe: remove the line and see the cases red.
