---
slug: site-chrome
title: Shared site chrome
tldr: One header and one footer on every route, one 960 px column with 680 px prose, one type scale, localized chrome strings and <html lang>.
summary: A layout route renders the one header, the one main landmark in the site's 960 px column and the one footer for every page; the project routes add a breadcrumb and back link; chrome text, the header brand, theme first paint and the document language follow the visitor's locale and stored theme; a failed content load or a render error shows one plain alert, and every page loads the central panel's beacon.
tags:
  - site
  - layout
  - i18n
  - design-tokens
sources:
  - frontend/src/App.tsx
  - frontend/src/components/ErrorBoundary.tsx
  - frontend/src/components/ErrorBoundary.test.tsx
  - frontend/src/components/ErrorState.tsx
  - frontend/src/contexts/LanguageContext.test.tsx
  - frontend/src/components/Header.tsx
  - frontend/src/components/header/*
  - frontend/src/components/layout/*
  - frontend/src/components/projects/ProjectsLayoutShell.tsx
  - frontend/src/pages/projects/ProjectsIndexPage.tsx
  - frontend/src/pages/projects/ProjectsIndexPage.test.tsx
  - frontend/src/components/projects/__tests__/ProjectsLayoutShell.test.tsx
  - frontend/src/lib/layout.ts
  - frontend/src/contexts/LanguageContext.tsx
  - frontend/src/hooks/useTheme.ts
  - frontend/src/pages/NotFound.tsx
  - frontend/src/lib/utils.ts
  - frontend/src/index.css
  - frontend/src/main.tsx
  - frontend/tailwind.config.ts
  - frontend/index.html
  - frontend/tests/e2e/projects-cluster/nav-projects.spec.ts
  - frontend/tests/e2e/projects-cluster/layout-shell.spec.ts
  - frontend/tests/e2e/pages/theme-first-paint.spec.ts
---

## What it does

Every page, the resume, the project index, each project page, the blog pages and the 404,
carries the same header: the owner's name, a Resume link, a Projects link, a Blog link once a
post is published, a theme toggle and a language selector, and the same footer with the owner's
contact links, all in the visitor's language.

## Current behavior

- `SiteLayout` is the layout route of every route in `App.tsx`: one fixed `Header`, one
  `<main id="main-content">` offset by the `--header-h` token (76 px, 64 px from 768 px) that
  holds the page in the site column, then one `<footer>`. No page renders its own header,
  `<main>` or footer.
- `lib/layout.ts` holds `COLUMN`, at most 960 px with 20 px side padding (24 px from `md`), and
  `PROSE`, a 680 px cap. The main column and the footer row use `COLUMN`, so the home and the
  project routes share one width; the hero story, role summaries, the library page's prose and
  a blog post use `PROSE`, and no other module writes the 680 px cap.
- Footer: `© <year> <owner>`, the year read from the clock at render, then Email
  (`mailto:` `profile.email`), LinkedIn and GitHub (`profile.linkedinUrl`, `profile.githubUrl`,
  new tab). Its landmark label and link texts come from `siteChrome.footer`; no production
  module under `src/` holds an email or URL literal.
- Header: the brand is the active content's `siteChrome.footer.owner`, the owner the footer and
  the RSS title also read; then Resume (`/`) and Projects (`/projetos`) as `NavLink`s, then Blog (`/blog`) exactly
  when the build-time constant `__BLOG_PUBLISHED__` is true: `vite.config.ts` sets it on a
  production build from the post reader's published list ([[blog]]), so the dev server and a
  build with no published post show two links. The current link carries `aria-current="page"`
  and an amber underline; Projects is current on every `/projetos*` route and Blog on every
  `/blog*` route. Below `md` the links sit in a second row under the name, theme and language;
  there is no menu button. The nav E2E spec expects Blog exactly when `/blog/index.json` lists a
  post.
- Chrome strings come from the active locale's `siteChrome` block: nav label and links, theme
  toggle labels, language selector label, breadcrumb label and root, the back link, the blog
  pages' strings and the footer. `siteChrome` is required, so no reader guards it. The games empty state, whose link is
  `profile.githubUrl`, and the 404 text come from the same content file.
- `<html lang>` follows the active locale: `pt-BR` for pt, `en` and `de` otherwise.
- `LanguageProvider` loads the first locale's content on mount and renders nothing until it
  arrives. A language switch loads the new locale first and only on success sets the language,
  the content, `<html lang>` and the stored language together: a failed switch changes nothing,
  and when switches overlap the last one requested wins. A failed first load (a non-OK status,
  or a body that is not JSON, as the CDN's HTML fallback for a missing file is) and a render
  error, caught by the one `ErrorBoundary` at the root of `App`, show one plain English alert
  (`role="alert"`, `lang="en"`) instead of a blank page; no rejection goes unhandled.
- The site keeps only the visitor's own choices: the language under `lang`
  (`LanguageContext.tsx`) and the theme under `theme` (`useTheme.ts`), both in `localStorage`.
  It sets no cookie and writes no identifier.
- Every page, the built project and post pages included ([[blog]]), loads the central panel's
  `beacon.js` from one deferred tag at the end of `<body>`, after the app's entry script, so the
  app never waits on the panel's host. The beacon sends page views and one event per click with
  its position and up to 120 bytes of the button or link text; it sets no cookie, stores nothing
  on the device and sends nothing on `localhost`, `*.localhost`, `127.0.0.1` or `[::1]`.
- First paint is dark unless the stored theme is `light`; the inline script in `index.html` and
  `useTheme` decide the same way, whatever the OS colour scheme.
- Type scale, the only font sizes the header and project parts use: `text-label` 12 px and
  `text-meta` 13 px (JetBrains Mono), `text-body` 16, `text-item` 17/600, `text-hero` 20/700,
  `text-title` 32/700 and `text-title-sm` 28/700 (Inter). `cn()` merges these steps as font
  sizes. Inter loads at weights 400, 600 and 700 only. Each home section title is a
  `SectionHeading`: an `h2` on `text-label`, uppercase and muted.
- `ProjectsLayoutShell` wraps `/projetos` and `/projetos/:slug` inside the site column: a
  breadcrumb (Projects, then the project's name), the page, and on a project page a back link
  after it. The shell sets no document title. `ProjectsIndexPage` sets the document title,
  the description and the `og:title` and `og:description` tags from the locale's
  `projectsV2.index.title` and `.description` through `useDocumentSeo`, as a project page does
  from its own `seo`; the index title carries no brand suffix. The build prerenders no static
  head for `/projetos` or `/blog`, so a reader that runs no script sees the site's default title
  there.
- One amber accent; no nested card, accordion or stat chip in the project parts.

## Boundaries

- The resume's sections inside the column: [[resume-home]]. `/blog` and `/blog/:slug` render
  under `SiteLayout`, outside the projects shell; their pages, the share image and the RSS link
  in `index.html`'s head: [[blog]]. The header carries no in-page anchors.
- The library page body: [[library-page]]. Chrome key parity across locales: [[content-contract]].
