# Job 7 — the header brand comes from content (FR5)

Wave 3, waits on nothing inside its wave. Paths are relative to the repo root. Tasks run serially, one tree each. Seam: PLAN §2.2 item 12.

| task | who | AC | `W:` | outcome |
|---|---|---|---|---|
| J7.T1 | sr | AC5.1 | `frontend/src/components/header/Header.test.tsx` | RED: a content with a different `siteChrome.footer.owner` shows that owner |
| J7.T2 | jr | AC5.1 | `frontend/src/components/Header.tsx` | the brand span renders `footer.owner` |

## Task notes

- **J7.T1.** Add a case serving, through `vi.stubGlobal("fetch", …)` (the file already unstubs in `afterEach`), the committed `en.json` with `siteChrome.footer.owner` replaced by `"Test Owner"` for `/content/en.json` and `/content/pt.json`; render `<Header />` as `renderHeader` does and expect `getByText("Test Owner")` and `queryByText("Marco Menezes")` null. `:46` (`getByText("Marco Menezes")`) and `chromeOf()` stay untouched: all three locales hold the same owner, so `:46` passes before and after, and `chromeOf`'s declared type has no `footer`. Read the committed `en.json` for the new case with `JSON.parse(readFileSync(...))` typed loosely inside the case, the path resolved from the test file's own location (`fileURLToPath(new URL("...", import.meta.url))`), never from `process.cwd()`. One `test(J7.T1)` commit, body AC5.1. Red: the brand shows the literal.
- **J7.T2.** `const { nav, footer } = content.siteChrome;` and `<span className="text-item">{footer.owner}</span>`; the class, the position and every other line stay. Sweep: `git grep -n "Marco Menezes" frontend/src/components` prints no `Header.tsx` hit.

## Definition of done

- J7.T1: `npx vitest run src/components/header/Header.test.tsx` red on the new case only; `npm run typecheck` exits 0; `git diff` shows `:46` unchanged.
- J7.T2: `npm --prefix frontend run verify` exits 0; `npx vitest run src/components src/pages` green.
- Reviewer probe: put the literal back and see the new case red.
