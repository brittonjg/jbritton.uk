# jbritton.uk

Personal website and blog for [James Britton](https://jbritton.uk) — Head of Engineering at [Cuvva](https://www.cuvva.com).

Built with Next.js 16, TypeScript, and Tailwind CSS v4. Statically exported and served as static assets on Cloudflare Workers.

---

## Tech Stack

| Dependency | Version | Purpose |
|---|---|---|
| Next.js | 16 | App Router, static export, metadata API, `next/font` |
| React | 19 | UI framework |
| TypeScript | 6 | Type safety |
| Tailwind CSS | 4 | Utility-first styling (CSS-based config, no `tailwind.config.js`) |
| @tailwindcss/typography | 0.5 | Prose styling for blog content |
| next-themes | 0.4 | Dark / light mode with system preference |
| next-mdx-remote | 6 | Server-side MDX rendering for blog posts |
| gray-matter | 4 | YAML frontmatter parsing |
| remark-gfm | 4 | GitHub Flavoured Markdown (tables, strikethrough, etc.) |
| rss-parser | 3.13 | Pulls Substack posts into the blog at build time |
| server-only | 0.0 | Fails the build if a client component imports server-side code |
| Vitest | 4 | Unit and component tests |
| Testing Library, jsdom | 16, 29 | DOM tests for the client components |

Animations are plain CSS (`src/styles/globals.css`); there is no animation library.

---

## Getting Started

```bash
# Clone the repo
git clone git@github.com:brittonjg/jbritton.uk.git
cd jbritton.uk

# Install dependencies
npm install

# Start the dev server (http://localhost:3000)
npm run dev

# Production build (outputs to out/)
npm run build

# Lint
npm run lint

# Type check
npm run typecheck

# Tests (the second run catches dates that shift with the time zone)
npm test
TZ=America/New_York npm test

# Re-run tests on every change
npm run test:watch

# Rebuild the hero portrait files after replacing src/assets/images/selfie.jpg
npm run generate-portrait

# Rebuild src/app/favicon.ico after changing src/app/icon.svg
npm run generate-favicons
```

Node 24 (`.nvmrc`; `package.json` requires `>=24`).

---

## Project Structure

```
src/
├── app/                        # Next.js App Router pages
│   ├── layout.tsx              # Root layout: fonts, ThemeProvider, Header, Footer
│   ├── page.tsx                # Home: hero, currently, career at a glance, posts, contact
│   ├── sitemap.ts              # Sitemap, generated at build time
│   ├── opengraph-image.tsx     # Share image, rendered at build time
│   ├── not-found.tsx           # Custom 404
│   ├── blog/
│   │   ├── page.tsx            # Blog index
│   │   └── [slug]/page.tsx     # Individual blog post (MDX)
│   ├── experience/page.tsx     # Career timeline
│   └── cv/page.tsx             # Web resume + PDF download
│
├── assets/                     # Build-time sources, never served
│   ├── fonts/                  # .ttf files for the share image
│   └── images/selfie.jpg       # Source of the portrait files in public/images/portrait/
│
├── components/
│   ├── layout/                 # Header, MobileMenu, Footer, Container
│   ├── home/                   # Hero, Currently, CareerGlance, LatestPosts, TimelineRow, ContactBand
│   ├── blog/                   # PostCard, PostList, EmptyState, mdx/ (Callout)
│   ├── experience/             # ExperienceTimeline, ExperienceEntry, RoleCard, HighlightList, HighlightDisclosure, Duration, LiveDuration
│   ├── cv/                     # ResumeSection, DownloadButton
│   ├── seo/                    # JsonLd, structuredData (schema.org data)
│   └── ui/                     # Button, TextLink, Tag, SectionHeader, SkipLink, SocialLinks, ThemeToggle, AnimatedSection, icons, useMounted
│
├── content/
│   ├── blog/                   # MDX blog posts
│   │   └── hello-world.mdx
│   └── experience.json         # Professional history + education
│
├── lib/
│   ├── blog.ts                 # Local MDX posts, validated; merged with Substack posts by getAllBlogPosts() (server-only)
│   ├── rss.ts                  # Fetches the Substack feed at build time (server-only)
│   ├── experience.ts           # Loads and validates experience.json (server-only)
│   ├── dates.ts                # Date ranges and durations, in UTC (safe for client components)
│   ├── constants.ts            # siteConfig, socialLinks, navItems
│   ├── metadata.ts             # createPageMetadata(): title, canonical, Open Graph and Twitter for every route
│   ├── tokens.ts               # Light-theme colours for the build-time share image
│   ├── __fixtures__/           # Sample posts and data for the tests
│   └── *.test.ts               # Library tests
│
├── styles/
│   └── globals.css             # Tailwind v4 @theme, CSS variables, dark mode, print styles
│
└── types/
    ├── blog.ts                 # Frontmatter, Post
    └── experience.ts           # Company, Role, Education, ExperienceData

test/
├── helpers/matchMedia.ts       # matchMedia stand-in for jsdom
└── stubs/server-only.ts        # Empty stand-in for the server-only package in tests

scripts/
├── generate-portrait.mjs       # src/assets/images/selfie.jpg → public/images/portrait/
├── generate-favicons.mjs       # src/app/icon.svg → src/app/favicon.ico
└── prune-blog-placeholder.mjs  # postbuild: removes out/blog/_none* (see Blog Placeholder below)

public/
├── _headers                    # Security headers and caching rules (Cloudflare)
├── robots.txt
├── images/portrait/            # AVIF, WebP and JPEG hero portraits
└── pdf/JBrittonCV.pdf          # CV download
```

Component tests (`*.test.tsx`) sit next to the component they cover. Root config: `vitest.config.mts`, `vitest.setup.ts`, `wrangler.toml`, `.nvmrc`.

---

## Pages & Routes

| Route | Description |
|---|---|
| `/` | Homepage — animated hero, social links, latest 3 blog posts |
| `/blog` | Blog index — local and Substack posts, newest first |
| `/blog/[slug]` | Individual blog post — MDX rendered with prose styling |
| `/experience` | Career timeline — dates, a rail that draws as you scroll, and role cards; on mobile the dates sit above each card |
| `/cv` | Web resume with PDF download button, print-friendly CSS |
| `/sitemap.xml` | Auto-generated sitemap |
| `/robots.txt` | Allows everything and points at the sitemap (`public/robots.txt`) |
| `/opengraph-image` | Share image, rendered at build time; one image serves Open Graph and Twitter |

---

## Content Management

### Adding a Blog Post

Create a new `.mdx` file in `src/content/blog/`:

```mdx
---
title: "Your Post Title"
date: "2026-03-15"
excerpt: "A short description shown in post cards."
tags: ["leadership", "engineering"]
published: true
---

Your content here. Supports **bold**, *italic*, [links](https://example.com),
code blocks, tables (via remark-gfm), and custom components like:

<Callout type="info">
  This is a highlighted callout.
</Callout>
```

**Frontmatter fields:**

| Field | Type | Required | Description |
|---|---|---|---|
| `title` | string | Yes | Post title |
| `date` | string | Yes | A real calendar day, `YYYY-MM-DD` (an unquoted date works too). Used for sorting and display. |
| `excerpt` | string | Yes | Short description for cards and meta tags |
| `tags` | string[] | Yes | Tag labels shown as orange pills |
| `published` | boolean | Yes | `true` or `false`, without quotes. `false` keeps it as a draft: no page, not listed, not in the sitemap |
| `coverImage` | string | No | Reserved. It's checked as a string, but no page shows it yet |

The file name is the post's URL slug and must match `[a-z0-9-]+`. Every `.mdx` file is validated, drafts included, so a broken draft fails the build and the error names the file.

Posts are sorted by date (newest first). Reading time is calculated automatically at 200 words/minute.

### Blog Placeholder

Next.js fails a static export when `/blog/[slug]` has no routes to build, which is the case while every post is a draft. In that case the route returns a placeholder slug, `_none`, and `scripts/prune-blog-placeholder.mjs` (the `postbuild` step) deletes it from `out/` so it never deploys. Once a post is published there is nothing to prune.

### Updating Experience Data

Edit `src/content/experience.json`. The schema:

```jsonc
{
  "roles": [
    {
      "title": "Head of Engineering",
      "company": { "name": "Cuvva", "url": "https://www.cuvva.com" },
      "startDate": "2023-01",    // YYYY or YYYY-MM
      // no "endDate": a role without one is current and shows as "Present"
      "location": "London, UK",
      "description": "Leading engineering across...",
      "highlights": ["Led migration to...", "Grew team from..."],
      "tags": ["leadership", "fintech"]
    }
  ],
  "education": [
    {
      "institution": "Newcastle University",
      "degree": "BSc (Hons)",
      "field": "Computer Science",
      "startDate": "2013",
      "endDate": "2016",
      "location": "Newcastle upon Tyne, UK"
    }
  ]
}
```

Leave out `url`, `logo` and `endDate` rather than setting them to `null`: `null` fails validation. The build checks the whole file (`validateExperience()` in `src/lib/experience.ts`), and the error names the field that's wrong.

### Replacing the CV PDF

Drop the new file at `public/pdf/JBrittonCV.pdf` (same filename). The download button and link will pick it up automatically.

The current PDF still links to `https://britton.app` inside the document. Fix that in the source document before the next export.

---

## Styling

### Tailwind v4 (CSS-based config)

There is **no `tailwind.config.js`**. Tailwind v4 is configured entirely in `src/styles/globals.css`: the `@theme` block holds the design system v2 tokens (colour, radius, shadows, layout, type styles and motion), and the `.dark` block overrides the colours for dark mode. That file is the only place colour values live.

Use the semantic utilities (e.g. `text-text-primary`, `bg-surface`, `border-border-control`, `text-accent`, `text-heading-1`, `duration-fast`), which switch between light and dark automatically. The full token reference is in `CLAUDE.md`.

### Adding a New Colour

1. Add a CSS variable in the `@theme` block in `globals.css`
2. Add a dark mode override in the `.dark` block
3. Reference it in Tailwind classes as `text-{name}` / `bg-{name}`

---

## Components

### Conventions

- **Filenames**: PascalCase (`PostCard.tsx`, `AnimatedSection.tsx`)
- **Grouping**: By feature area (`blog/`, `experience/`, `cv/`, `home/`, `layout/`, `ui/`)
- **Server by default**: All components are server components unless they need client features
- **Client components**: Add `"use client"` only when using React hooks or browser APIs
- **Server-only code**: `lib/blog.ts`, `lib/rss.ts` and `lib/experience.ts` import `server-only`. A client component can't import them; shared pure helpers go in `lib/dates.ts`
- **Props**: Define interfaces inline in the component file. Use shared types from `src/types/` when the type is used across multiple components.
- **Icons**: SVG elements inline — no external icon libraries

### Key Reusable Components

| Component | Path | Description |
|---|---|---|
| `Container` | `layout/Container.tsx` | Max-width wrapper (`max-w-reading`, or `width="wide"`) |
| `Header` / `MobileMenu` | `layout/` | One nav; collapses into a panel below 40rem (640px at the default text size) |
| `Footer` | `layout/Footer.tsx` | © year and social text links |
| `SkipLink` | `ui/SkipLink.tsx` | Skip to main content |
| `Button` / `TextLink` | `ui/` | Call-to-action buttons (all states) and arrow links |
| `AnimatedSection` | `ui/AnimatedSection.tsx` | Scroll-triggered section reveal (CSS, plays once) |
| `Tag` | `ui/Tag.tsx` | Amber pill badge for labels |
| `SocialLinks` | `ui/SocialLinks.tsx` | Row of social media SVG icons |
| `ThemeToggle` | `ui/ThemeToggle.tsx` | Dark/light toggle with crossfade |
| `ExperienceTimeline` / `ExperienceEntry` | `experience/` | Experience page timeline that draws with scroll |
| `HighlightList` / `HighlightDisclosure` | `experience/` | Role bullets; a "Show more" toggle only when some are over the limit, and every bullet is in the server HTML |
| `Duration` / `LiveDuration` | `experience/` | Role length; a "Present" role is recalculated in the browser |
| `JsonLd` | `seo/JsonLd.tsx` | Renders schema.org structured data |

---

## Deployment

### Cloudflare Workers (CI/CD)

`.github/workflows/deploy.yml` is the only production deployer. It runs on every pull request, every push to `main`, a daily schedule (06:17 UTC) and manual runs. Each run does `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `TZ=America/New_York npm test` and `npm run build`. Pushes to `main`, the schedule and manual runs then deploy the verified `out/` artifact with `wrangler deploy`, which uploads it as the static assets of the `jbritton` Worker (see `wrangler.toml`). A failing check stops the deploy; pull requests never deploy.

The daily run rebuilds the site so new Substack posts appear without a commit. Run the workflow by hand with `allow_rss_fallback` to deploy while the Substack feed is down.

Cloudflare's Workers Builds integration only builds pull request previews. Actions are pinned to commit SHAs, and Dependabot opens the PRs that update them.

**Required GitHub secrets:**

| Secret | Description |
|---|---|
| `CLOUDFLARE_API_TOKEN` | API token with permission to edit Workers |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account ID |

### Manual Deploy

```bash
npm run build
npx wrangler deploy
```

### Headers

`public/_headers` sets the security headers (an enforced Content Security Policy, HSTS for one year without `includeSubDomains`, cross-origin isolation headers), a one-year immutable cache on hashed files under `/_next/static/`, a day of caching plus stale-while-revalidate for the portrait, PDF, favicons and share image, and the content type and cross-origin policy of `/opengraph-image`. The CSP allows `'unsafe-inline'` for scripts and styles because the static export inlines its payload. The comments in the file explain each rule.

`wrangler.toml` serves `out/` with `html_handling = "drop-trailing-slash"` and `not_found_handling = "404-page"`.

---

## Substack Posts

`src/lib/rss.ts` reads the Substack feed at build time, and `getAllBlogPosts()` merges those posts with the local MDX posts; Substack posts link out to Substack. The fetch has an 8-second timeout, runs once per build, and keeps only `https` links on `brittonj.substack.com`.

If the feed can't be fetched, the result depends on `RSS_REQUIRED`. CI sets `RSS_REQUIRED=1` on every run except pull requests, and then the build fails rather than ship a site without Substack posts (set `ALLOW_RSS_FALLBACK=1`, or run the workflow by hand with `allow_rss_fallback`, to override it). Without `RSS_REQUIRED`, such as a local build, it warns and carries on with local posts only.

New Substack posts appear after the next build. The daily scheduled deploy provides one.
