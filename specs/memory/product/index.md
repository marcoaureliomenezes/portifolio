---
slug: index
title: portifolio
tldr: The static site marco-menezes.com, one person's resume, projects and blog in three languages, its text edited in a central panel and its code deployed to AWS.
summary: What the site is, each capability with its entry point and its atom, the tech, the known limits and the product decisions in force.
tags:
  - product
  - index
---

# portifolio

## What it is

- The professional site of Marco Menezes, a data engineer: his resume, his personal projects and his blog, at `https://marco-menezes.com`, with a stage copy at `https://stage.marco-menezes.com`.
- A visitor reads it in Portuguese, English or German; its owner edits the text and writes the posts.
- It is a static site: a React app and prerendered pages in a private S3 bucket behind CloudFront. It has no server and no database.
- Two publishers write to each bucket. A deploy of this repo writes the app, the pages, the media and the content schema; the central panel, a product of its own outside this repo, writes the site's text, `content/<lang>.json`, and receives the page views and clicks.

## Capabilities

Paths are relative to the repo root; `npm` scripts run in `frontend/`; each link is an atom under `specs/memory/product/`.

### What a visitor sees

- Resume home: hero, experience, two featured projects, skills, certifications and education in one column. Entry: `/`. Atom: [resume-home](resume/resume-home.md)
- One header and one footer on every route, with theme, language and a plain alert when content fails to load. Entry: `frontend/src/App.tsx`, the routes. Atom: [site-chrome](site/site-chrome.md)
- Projects index: one card per project. Entry: `/projetos`. Atom: [site-chrome](site/site-chrome.md)
- Library pages: purpose, install line, scenes in motion, an example to copy and facts linked to their source. Entry: `/projetos/<slug>`. Atom: [library-page](projects/library-page.md)
  - rand-engine. Entry: `/projetos/rand-engine`. Atom: [rand-engine-page](projects/rand-engine-page.md)
  - dadaia-workspace. Entry: `/projetos/dadaia-workspace`. Atom: [dadaia-workspace-page](projects/dadaia-workspace-page.md)
- Architecture of this site: diagram, stack, monthly costs, decisions and links. Entry: `/projetos/portifolio`, `frontend/src/pages/projects/MetaProjectTemplate.tsx`. No atom.
- Games: one card per browser game, each linking out to play it and to its code. Entry: `frontend/src/pages/projects/GamesProjectTemplate.tsx`. No atom.
- Blog: an index with a tag filter, one page per post and an RSS feed. Entry: `/blog`, `/blog/<slug>`, `/blog/rss.xml`. Atom: [blog](blog/blog.md)

### What the owner and the agents run

- Edit the site's text without a deploy, in the central panel, held to the published schema. Entry: `npm run schema:export`, `npm run check:i18n-projects`. Atom: [content-contract](content/content-contract.md)
- Write a post: a Markdown folder that the build turns into its page. Entry: `frontend/content/blog/<slug>/index.md`, then `npm run build && npm run preview`. Atom: [blog](blog/blog.md)
- Record a library's scenes from its pinned PyPI version. Entry: `frontend/media/capture.sh <project> <scene> <venv-dir>`. Atom: [scene-media](media/scene-media.md)
- Deploy: a push to `develop` goes to stage, a push to `main` to production. Entry: `.github/workflows/deploy.yml`. Atom: [deploy-infrastructure](infra/deploy-infrastructure.md)
- Change the infrastructure: a manual apply per environment. Entry: `.github/workflows/terraform.yml`. Atom: [deploy-infrastructure](infra/deploy-infrastructure.md)
- Check the site in a real browser: a smoke set on each pull request, every spec weekly. Entry: `npm run test:e2e`. Atom: [e2e-suite](quality/e2e-suite.md)

## Tech

- React 18, TypeScript, Vite 7, React Router 7, Tailwind CSS 3 with Radix UI parts; Node 22 or later.
- zod for the content contract and its JSON Schema export; `marked` renders the posts at build time.
- Vitest with Testing Library, Playwright with axe, Lighthouse CI, ESLint; ffmpeg for the scenes.
- AWS S3, CloudFront, ACM, Route 53, IAM and SSM through Terraform; GitHub Actions signs in to AWS by OIDC.
- Structure: `specs/memory/ARCHITECTURE.md`; tests and gates: `specs/memory/QUALITY.md`.

## Known limits

- The blog holds no post, so its index is empty and the header shows no Blog link.
- A post, an image, a clip or `cv.pdf` changes only by a commit and a deploy; the panel edits text alone.
- The title and description a crawler reads on a project page come from `frontend/public/content/pt.json` at build time: an edit made in the panel reaches the browser, not that served head, and the head is in Portuguese only.
- `/projetos` and `/blog` have no served head of their own: a reader that runs no script sees the site's default title there.
- An unknown path answers with status 200 and the app's own 404 page.
- A new or emptied bucket serves no text until the panel's first publish; the site then shows one plain English alert.
- The browser does not validate the content it loads: the schema is enforced where the text is written.
- A library page describes its pinned version. No check reports a newer release, and moving the pin means recording the scenes again.
- The panel's beacon loads from another origin with no integrity hash, and the site sends no Content-Security-Policy.
- The site shows no privacy or cookie notice; whether it owes one is the owner's open question.
- No workflow removes infrastructure: the apply refuses a plan that deletes or replaces a resource.

## Product decisions

Each is in force until the operator rules otherwise.

- Text is edited in the central panel, and a deploy never writes or deletes the bucket's `content/`: an edit needs no deploy, and a deploy must not undo one.
- The home is the resume, minimal: one column, no framed or folded section, a closed Details control per role: frames and too much at once made it hard to read.
- The home's project cards show a still image, and motion lives on the project page: the home then loads no video.
- The look is dark by default, one amber accent, Inter and JetBrains Mono; a scene plays muted and looped, and a still replaces it under reduced motion.
- A library page states only what its pinned PyPI release ships, each fact linked to its source at that tag: every claim can then be checked.
- A post is a Markdown folder in this repo and the build writes its HTML: a crawler that runs no script reads the post and its own head.
- A post has one language, chosen by its author, and every visitor sees it listed with a language tag.
- The Blog link appears only once a post is published.
- A route's HTML is served as an object of its own, not through an edge function: the function needed a Terraform and IAM change when the Terraform workflow was failing and its role perhaps lacked the CloudFront permissions; the deploy's own upload needs neither.
