# CLAUDE.md — jbritton.uk

## Project

Personal website and blog for James Britton, Head of Engineering at Cuvva. Live at https://jbritton.uk.

Built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, and MDX. **Fully static** — no server, no database, no CMS. Deployed to Cloudflare Workers as static assets (`wrangler.toml` serves `out/`).

**Browser support:** Baseline Widely available features can be used as they are. Anything newer (Baseline Newly available or Limited) only as progressive enhancement, with a fallback so the page still works without it. Check a feature's status before using it.

## Commands

```bash
npm run dev               # Dev server on localhost:3000
npm run build             # Production build → out/ (postbuild prunes the blog placeholder)
npm run lint              # ESLint
npm run typecheck         # tsc --noEmit
npm test                  # Vitest: src/**/*.test.{ts,tsx} and test/
npm run generate-portrait # Rebuild public/images/portrait/ from src/assets/images/selfie.jpg
npm run generate-favicons # Rebuild src/app/favicon.ico from src/app/icon.svg
```

Verify changes with `npm run lint`, `npm run typecheck`, `npm test`, `TZ=America/New_York npm test` and `npm run build`, then check the output in `out/`. CI runs all five before every deploy and on every pull request (`.github/workflows/deploy.yml`). The second test run catches dates that shift with the time zone.

Node 24 (`.nvmrc`; `engines` in `package.json` requires `>=24`).

### Tests

- Vitest, configured in `vitest.config.mts`. Library tests (`src/lib/*.test.ts`) run in Node and use the fixtures in `src/lib/__fixtures__/`.
- Component tests are `*.test.tsx`. Start the file with `// @vitest-environment jsdom`. Testing Library and the jest-dom matchers load from `vitest.setup.ts`. jsdom has no `matchMedia`: call `installMatchMedia()` from `test/helpers/matchMedia.ts`.
- `server-only` is aliased to an empty stub (`test/stubs/server-only.ts`), so tests can import server code.
- Mock `next/navigation` and `next/link` for components that navigate (`Header.test.tsx` shows how).
- `src/lib/tokens.test.ts` reads `globals.css` as text and fails if `tokens.ts` drifts from the light theme.
- jsdom computes the "Show more for …" toggle's name as "Show morefor …": it drops the space inside the hidden span, browsers keep it. Match the role label at the end of the name.

### Deployment

- GitHub Actions is the only production deployer (`.github/workflows/deploy.yml`). Pushes to `main`, a daily 06:17 UTC schedule and manual runs verify (lint, typecheck, both test runs, build), then deploy the verified `out/` artifact with `wrangler deploy`. A failed check stops the deploy. Pull requests run the same checks and never deploy.
- The daily run rebuilds the site, so new Substack posts appear without a commit.
- Cloudflare's Workers Builds integration only builds pull request previews.
- Actions are pinned to commit SHAs and Dependabot updates them.
- `wrangler.toml` serves `out/` with `html_handling = "drop-trailing-slash"` and `not_found_handling = "404-page"`.
- Headers live in `public/_headers`: security headers on every response (an enforced CSP, HSTS for one year without `includeSubDomains`, COOP and CORP), a one-year immutable cache on `/_next/static/`, and a day plus stale-while-revalidate on the portrait, PDF, favicons and share image. The CSP allows `'unsafe-inline'` for scripts and styles because the static export inlines its payload and the pages don't hydrate without it. `/opengraph-image` gets `Content-Type: image/png` and `Cross-Origin-Resource-Policy: cross-origin`. The file's comments say why each rule is there.

### Error Monitoring (Sentry)

- `src/instrumentation-client.ts` starts `@sentry/nextjs` in the browser: errors and 10% of page traces. There is no server or edge config, because nothing runs on a server. Reports go to the `jbritton/jbritton-uk` project (EU region).
- `src/app/global-error.tsx` reports render errors and shows a reload page. It replaces the root layout, so it has no header or web fonts.
- `dataCollection` turns off IP addresses, cookies, request bodies and query strings, and keeps only the user agent header. Leaving a category out turns it on.
- Console output isn't captured, because Sentry would send it unfiltered. Error messages are sent as written, so never put personal data or secrets in one.
- The Sentry host is in the CSP's `connect-src` (`public/_headers`). `src/lib/csp.test.ts` fails if it stops matching the DSN.
- `withSentryConfig` in `next.config.ts` uploads source maps when the `SENTRY_AUTH_TOKEN` repository secret is set, then deletes them, so `out/` never holds a `.map` file. Pull requests don't get the token.

## Architecture

### Static Export

The site uses `output: "export"` in `next.config.ts`. This means:

- **No API routes** — `src/app/api/` does not exist and must not be created
- **No server actions** — no `"use server"` directives
- **No dynamic rendering** — everything is prerendered at build time
- **No `getServerSideProps`** — this is App Router, use `generateStaticParams()` for dynamic routes
- `sitemap.ts` requires `export const dynamic = "force-static"` to work with static export

### App Router

- Pages are in `src/app/` using the App Router convention
- NOT the Pages Router (`pages/` directory does not exist)
- Dynamic route params are `Promise<{ slug: string }>` — must be awaited

### Server vs Client Components

- **Default**: All components are server components (no directive needed)
- **Add `"use client"` only when** the component uses:
  - React hooks (`useState`, `useEffect`, `usePathname`, etc.)
  - Browser APIs (`window`, `document`, `localStorage`)
  - next-themes (`useTheme` hook)
- Client components: `app/global-error.tsx`, `Header.tsx`, `AnimatedSection.tsx`, `ThemeToggle.tsx`, `experience/ExperienceTimeline.tsx`, `experience/HighlightDisclosure.tsx`, `experience/LiveDuration.tsx`
- `Duration` and `HighlightList` are server components. Each renders a client one only when it's needed: `LiveDuration` for a "Present" role, `HighlightDisclosure` for a list longer than `visibleCount`.
- `ui/useMounted.ts` is the hook for "false on the server and during hydration, true after" (built on `useSyncExternalStore`).
- `lib/blog.ts`, `lib/rss.ts` and `lib/experience.ts` start with `import "server-only"`, so importing one from a client component fails the build. Pure helpers a client component needs live in `lib/dates.ts`, which imports no data and no `fs`.

## Styling

### Tailwind v4 — No Config File

There is **no `tailwind.config.js` or `tailwind.config.ts`**. Tailwind v4 is configured entirely in CSS:

- `src/styles/globals.css` uses `@theme { }` to define design tokens
- `@plugin "@tailwindcss/typography"` enables prose styling
- `@custom-variant dark` (`.dark` and its descendants, screen only) enables dark mode
- `@source not "../../*.md"` keeps Tailwind from scanning the docs, so a class quoted in this file doesn't generate CSS
- Component styles sit in `@layer components`, so a utility passed through `className` overrides them. Rules that must beat utilities stay unlayered: `.press`, `.lift`, the entrance animations, and the reduced-motion, forced-colours and print blocks

### Colour Tokens

Always use the semantic colour tokens, never raw hex values. `globals.css` is the only file with colour values (plus `src/lib/tokens.ts`, a light-theme mirror for the build-time share image; `tokens.test.ts` fails if the two drift).

| Token | Usage |
|---|---|
| `bg-background` | Page background |
| `bg-surface` | Cards, header |
| `border-border` | Decorative dividers only |
| `border-border-strong` | Edges that must pass 3:1 (empty-state outline) |
| `border-border-control` | Secondary button edge (soft amber in dark mode) |
| `border-border-control-inverse` | Secondary button on the contact band |
| `text-text-primary` | Headings, body |
| `text-text-secondary` | Supporting copy |
| `text-text-tertiary` | Dates, meta |
| `text-accent` / `bg-accent` | Accent for any **text**: links, active nav, company names, primary button fill. A link inside running text also takes the `inline-link` utility (see Links in text) |
| `text-accent-hover` / `bg-accent-hover` | Hover and pressed |
| `bg-accent-decor` / `border-accent-decor` | Non-text marks only (dots, rings, rails, underlines), never text |
| `bg-accent-subtle` | Tag fill, icon-button hover tile |
| `text-on-accent-subtle` | Text on `bg-accent-subtle` |
| `text-on-accent` | Text on `bg-accent` |
| `bg-disabled-surface` / `text-disabled-text` | Disabled buttons |
| `bg-inverse-surface`, `text-inverse-text`, `text-inverse-text-secondary` | Contact band (dark in both themes) |
| `bg-inverse-accent`, `bg-inverse-accent-hover`, `text-on-inverse-accent` | Primary button on the contact band (`<Button tone="inverse">`) |

These switch between light and dark mode via CSS variables. Every text token meets 4.5:1 on `background` and `surface` in both themes, except `disabled-text`: 3.23:1 on `disabled-surface` in light and 3.53:1 in dark (WCAG 1.4.3 exempts disabled controls). Control edges, rails and icons meet 3:1. Check with a contrast calculation before changing a value.

### Other Tokens

- **Radius**: `rounded-sm` 6px (link focus outlines, skip link), `rounded-md` 12px (buttons, icon tiles), `rounded-lg` 16px (cards, panels, contact band), `rounded-full` (tags, avatar, dots).
- **Shadows**: `shadow-card` (every card), `shadow-raised` (post card hover, open mobile menu), `shadow-header` (scrolled header), `shadow-avatar`, `shadow-control` (none in light, amber glow in dark), `shadow-control-inverse`.
- **Spacing**: 4px base. Padding, margin and gap stay on 1 2 3 4 5 6 7 8 10 12 16 24 (4–96px). No `0.5`, `1.5`, `2.5` or `3.5` steps.
- **Layout**: `max-w-reading` 768px (`Container` default), `max-w-wide` 1040px (`<Container width="wide">`, Experience page), header `h-17` (68px), avatar 160px (144px on phones), date rail 104px (`grid-cols-entry`). Every interactive element is at least 44×44px (`min-h-11`, `size-11`; inline links use the `tap-target` utility).
- **Motion**: `duration-fast` 150ms (hover, colour, press, arrow nudge), `duration-base` 250ms (opening things, theme crossfade, header shadow), `duration-slow` 400ms (things appearing), `ease-standard` for everything (also the default for `transition`).

### Type Styles

DM Serif Display styles are paired with `font-display`: `text-display` (60/60, −0.5px), `text-heading-1` (48/52), `text-heading-2` (36/40), `text-heading-section` (32/37), `text-title-post` (24/29), `text-mark` (22/28).

Quicksand styles carry their own weight: `text-heading-3` (20/28, 700), `text-title` (16/22, 700), `text-body-large` (18/30, 500), `text-body` (16/26, 500, the body default), `text-label` (15/22, 600), `text-nav` (15/20, 600), `text-button` (15/20, 700), `text-small` (14/22, 500), `text-meta` (14/22, 600, use with `text-text-tertiary`), `text-tag` (12/16, 600). Section labels use the `eyebrow` utility. Never use Quicksand 400 at 14px or smaller.

### Motion Rules

- Animate only `opacity` and `transform` (plus grid-row height for panels that open).
- Entrances play once; nothing loops (the optional "Currently" dot pulse is off by default).
- All movement sits inside `@media (prefers-reduced-motion: no-preference)` or is removed by the reduced-motion block in `globals.css`.
- Content must be visible if an animation never runs: hidden starting states are added by script, never in the markup.

### Dark Mode

Managed by `next-themes` with class strategy. The `.dark` class on `<html>` overrides CSS variables, on screen only: print always uses the light tokens. System preference detection is enabled, and `disableTransitionOnChange` is on (the toggle crossfades with a View Transition instead). No manual dark: prefixes needed — the CSS variable approach handles it.

### Typography

- Fonts: **Quicksand** (variable, 300–700) and **DM Serif Display**, both via `next/font/google`, which downloads and self-hosts them at build time. Each sets a variable on `<html>` (`--font-quicksand`, `--font-dm-serif`) that `--font-sans` / `--font-display` in `globals.css` read, so the size-adjusted fallback face is part of the stack
- Blog prose uses `@tailwindcss/typography` as `prose prose-lg`, with no `prose-neutral` or `dark:prose-invert`. The `.prose` block in `globals.css` maps the plugin's `--tw-prose-*` variables to the semantic tokens, so both themes come from the same tokens: body, headings, bold and list text `text-primary`; blockquote text `text-secondary` with an `accent-decor` rule; bullets `accent-decor`; counters `accent` (digits are text, and `accent-decor` is 3.05:1 in light); inline code `on-accent-subtle` on `accent-subtle`, `rounded-sm`, `px-1`, no backticks; code blocks `inverse-text` on `inverse-surface`; `hr` and table borders `border`; captions `text-tertiary`
- Prose headings and table headings are `font-weight: 400`: DM Serif Display has only that weight, so anything heavier is faked bold. Keep new heading styles at 400
- That block is unlayered on purpose. The plugin emits its own `.prose` defaults into the utilities layer, which beats `@layer components`. A new prose rule that must beat the plugin goes there too, and a utility like `prose-code:bg-*` would also hit code inside `pre`, so use a `:not(pre) > code` rule instead
- Links in text: the `inline-link` utility (`globals.css`) is `text-accent` with a 1px `accent-decor` underline 4px below the text, and both go to `accent-hover` on hover (SC 1.4.1: colour alone can't mark a link). It is used by prose links (`prose-a:inline-link`), the hero's company link and a linked company name in `RoleCard`. Standalone links (nav, footer, buttons, `TextLink`, post card titles) don't use it. An unlinked company name stays plain `text-accent`, so the underline alone says "link". Keep `tap-target` on these links

### Print Styles

`@media print` rules in `globals.css` force `color-scheme: light`. The dark tokens and the `dark:` variant don't apply in print, so printing from the dark theme still gives dark text on white. Browsers drop backgrounds when printing, so anything made by a fill alone is redrawn as an outline.

- Hidden: `.header` (the site header, not bare `header` elements, so a post's own title, date, reading time and tags print), `footer`, `.skip-link` and `.no-print` (the post's "Back to writing" link and the CV download button carry it)
- `.reveal` sections print fully visible, whether or not they scrolled into view
- The Experience rail prints fully drawn (`--rail-fill: 1`) with every node filled; those fills use `print-color-adjust: exact`
- `.tag` (`Tag` and the Substack pill) prints with its 1px outline in `border-strong` and no fill
- `pre` prints as an outlined box in `text-primary`, because its dark fill would be dropped and leave pale text
- `#contact` prints as an outlined box (white, `text-primary` text, 1px `border-strong` outline, `rounded-lg`, `break-inside: avoid`). Its LinkedIn button prints as plain text showing the address: `ContactBand` holds the address in a `hidden print:inline` span and hides the label and icon with `print:hidden`
- On `/cv` each role and degree (`.resume-section-body > div > div`) stays on one page, and every heading has `break-after: avoid`

### Forced Colours

Windows High Contrast drops backgrounds and shadows. The `@media (forced-colors: active)` block in `globals.css` redraws what carries meaning with system colours: the nav underline (current page in `Highlight`), the Experience rail, fill and nodes, the `bg-accent-decor` dots, and an edge on `.press` buttons. Disabled and loading buttons (`.press:disabled`, `.press[aria-disabled="true"]`) draw their edge and label in `GrayText`. `Tag`, the Substack pill and the contact band are shapes made by a fill alone, so each has a transparent 1px outline (`outline outline-1 outline-transparent`): invisible in the normal themes, drawn by the system here. An outline takes no layout space and follows `border-radius`, so padding stays on the spacing scale. These elements aren't focusable, so the outline never meets the global `:focus-visible` outline; a focusable element would need a different edge. Anything new that shows state with a background or shadow needs a rule there too.

### Breakpoints

Width breakpoints are in rem, from Tailwind's `--breakpoint-sm` (40rem). In hand-written CSS use `@variant sm { … }` / `@variant max-sm { … }`; in scripts use `matchMedia("(width >= 40rem)")`. Never a pixel width, so the layout follows the visitor's text size (the `text-scale` meta in `layout.tsx` opts in to the OS setting). Never set a root `font-size`.

## Component Conventions

- **Filenames**: PascalCase (`PostCard.tsx`, `AnimatedSection.tsx`)
- **Organisation**: Group by feature (`blog/`, `experience/`, `cv/`, `home/`, `layout/`, `ui/`)
- **Props interfaces**: Define inline in the component file. Only use `src/types/` for interfaces shared across multiple files.
- **Icons**: Inline SVG elements — do not add icon libraries (Lucide, Heroicons, etc.). Icons used in more than one place live in `ui/icons.tsx`
- **Indexing**: `noUncheckedIndexedAccess` is on, so `array[i]` and `record[key]` are `T | undefined`. Narrow or check them; don't add `!`
- **Animations**: CSS only (keyframes and classes in `globals.css`). Use the `AnimatedSection` wrapper for the scroll-triggered section reveal. Framer Motion is not installed.
- **Layout wrapping**: Use `Container` component (`max-w-reading px-6`, or `width="wide"`) for page content width
- **Names**: components and their CSS class names match (`Header` → `.header`, `MobileMenu` → `.mobile-menu`, `SkipLink` → `.skip-link`, and so on)

### Key Reusable Components

- `Container` — max-width content wrapper, used on every page
- `SkipLink` — first focusable element, jumps to `<main id="main-content">`
- `Header` + `MobileMenu` — one copy of the nav; below the `sm` breakpoint (40rem) it collapses into a grid-row panel. `is-scrolled` adds `shadow-header` past 8px. A link click, a route change, a press outside, Escape (focus returns to the menu button) or widening past `sm` closes the panel. The source order is mark, menu button, nav panel, call to action, theme toggle, and Tab and the eye agree (SC 2.4.3). Below `sm` the top row reads mark, menu button, "Get in touch" (pushed right), theme toggle, and the open panel sits on its own row underneath (`order-last`, the only `order-*` class in the header). Closed, the panel is `visibility: hidden`, so Tab skips it; open, Tab goes menu button → panel links → "Get in touch" → theme toggle. From `sm` up it is mark, nav, call to action, theme toggle
- `Footer` — © year, then text links to every social profile
- `Button` — primary / secondary, `tone="inverse"` for the contact band, with `disabled` and `loading` states (`ui/Button.tsx`). `onClick` works on links as well as buttons. A loading button or link stays focusable (`aria-disabled`); a disabled link has no `href`. `external` opens in a new tab and adds a visually hidden "(opens in a new tab)"
- `TextLink` — accent "→" link with the arrow nudge
- `Tag` — `bg-accent-subtle text-on-accent-subtle` pill with a transparent 1px outline (forced colours) and the `.tag` class (print recolours that outline)
- `SectionHeader` — eyebrow plus optional section title
- `SocialLinks` — icon row (Last.fm is footer-only, flagged `footerOnly` in `constants.ts`)
- `ThemeToggle` — label names the theme it switches to; View Transition crossfade
- `AnimatedSection` — section reveal (fade and rise 8px, once)
- `Hero`, `TimelineRow`, `ContactBand` — homepage pieces. The hero's portrait and name are painted from the first frame (the ring still draws); the role line, bio, buttons and social links fade in and rise 8px, staggered 0, 120, 240 and 360ms with `--enter-delay`
- `RoleCard` — role card (not a link, never lifts) used by the Experience page and the homepage "Currently" section
- `ExperienceTimeline` + `ExperienceEntry` — Experience page rail that draws with scroll (`--rail-fill`)
- `HighlightList` — role bullets. A plain list when every bullet fits `visibleCount`; otherwise `HighlightDisclosure`, whose server HTML shows every bullet. Until it hydrates, `.collapsible-pending` (under `@media (scripting: enabled)`) collapses the extras so the page doesn't jump. Once mounted, collapsed bullets are `hidden="until-found"` where supported (find-in-page opens them) and `inert` elsewhere. The toggle's name is "Show more for <title> at <company>"
- `Duration` — a fixed length as plain text for an ended role; `LiveDuration` recalculates a "Present" role in the browser
- `JsonLd` (`seo/`) — renders structured data, escaping `<`; the data comes from `seo/structuredData.ts`
- `PostCard` — blog post preview; the only card that lifts on hover. Only the title is a link, its `::after` stretched over the card (so screen readers hear just the title)

## Content System

### Blog Posts

- Location: `src/content/blog/*.mdx`
- Parsed by: `src/lib/blog.ts` using `gray-matter`
- Rendered by: `next-mdx-remote/rsc` with `remarkGfm`
- Custom MDX components: `src/components/blog/mdx/index.ts` (currently exports `Callout`)

Frontmatter schema:
```yaml
title: string        # Required
date: string         # Required — YYYY-MM-DD, used for sorting (an unquoted date works too)
excerpt: string      # Required — shown in post cards and meta tags
tags: string[]       # Required — rendered as Tag pills
published: boolean   # Required — false = draft: no page, not listed, not in the sitemap
coverImage?: string  # Optional — reserved: validated as a string, but no page shows it yet
```

Reading time is calculated automatically (200 words/minute) — do not set it in frontmatter.

Every `.mdx` file is validated, drafts included, so a broken draft fails the build with the file name in the message. The file name is the slug and must match `[a-z0-9-]+`. `date` must be a real calendar day; it's normalised to `YYYY-MM-DD`.

### Experience Data

- Location: `src/content/experience.json`
- Types: `src/types/experience.ts` (Role, Company, Education, ExperienceData)
- Loaded by: `src/lib/experience.ts`, which checks the file at build time with `validateExperience()` and names the bad field in the error
- Omit `url`, `logo` and `endDate` rather than setting them to `null` (`null` fails validation). A role with no `endDate` is current. `getRoleKey()` gives each role its React key
- Used by: `/experience` page (timeline), `/cv` page (resume) and the homepage ("Currently" and "Career at a glance")
- Date helpers live in `src/lib/dates.ts` (no data import, so safe for client components). They are calendar-based and run in UTC, so a build or a browser in any time zone prints the same month. "Present" durations are recalculated in the browser by `LiveDuration.tsx`, because the static build would otherwise freeze them

### Metadata and SEO

- Every route sets its metadata with `createPageMetadata()` (`src/lib/metadata.ts`), so title, description, canonical, Open Graph and Twitter agree. Next.js replaces `openGraph` and `twitter` rather than merging them, so each page has to carry the share image itself.
- Structured data comes from `src/components/seo/structuredData.ts` (Person and WebSite on `/`, BlogPosting on posts) and renders through `JsonLd`.
- `sitemap.ts` gives posts their date as `lastModified` and leaves it off the static pages, so the file is the same on every build.

### Constants

`src/lib/constants.ts` contains:
- `siteConfig` — name, jobTitle, company, companyUrl, title, role, description, URL, locale
- `socialLinks` — array of { name, url, icon } for LinkedIn, GitHub, Instagram, Last.fm
- `navItems` — array of { label, href } for navigation

## Known Quirks

1. **Static sitemap**: `src/app/sitemap.ts` must export `const dynamic = "force-static"` or the build fails with static export
2. **Async params**: the blog route uses `params: Promise<{ slug: string }>` — must `await params` before accessing `.slug`
3. **Font files**: the site loads its fonts through `next/font/google`. The two `.ttf` files in `src/assets/fonts/` are read at build time only, by the share image (`opengraph-image.tsx` needs TTF); don't delete them
4. **Output tracing**: `outputFileTracingRoot: __dirname` in `next.config.ts` silences a workspace root warning
5. **Share image**: `src/app/opengraph-image.tsx` renders the 1200×630 PNG at build time, and it serves both Open Graph and Twitter (there is no `twitter-image.tsx`). Next.js writes it without a file extension, so `public/_headers` sets its `Content-Type` for Cloudflare
6. **Substack RSS**: `src/lib/rss.ts` fetches the feed at build time (8-second timeout, one fetch per build, https links on `brittonj.substack.com` only, ISO dates), and `getAllBlogPosts()` in `src/lib/blog.ts` merges those posts with the local MDX posts (Substack posts link out). If the fetch fails: with `RSS_REQUIRED=1` (CI sets it on every run except pull requests) the build fails, unless `ALLOW_RSS_FALLBACK=1`; otherwise it warns and builds without them. The repository variable `ALLOW_RSS_FALLBACK=true` sets the override for every CI run until it's removed. Every build logs how many posts it read. Substack answers 403 to GitHub's runners (seen from 29 November 2026), even with the feed-reader `User-Agent` the fetch sends, so CI builds have no Substack posts until there's another route to the feed. New Substack posts appear after the next build, which the daily deploy provides
7. **Blog placeholder**: Next.js fails a static export when `generateStaticParams()` returns no routes. With no published posts, `/blog/[slug]` returns a placeholder slug, `_none`. `scripts/prune-blog-placeholder.mjs` runs as `postbuild` and deletes `out/blog/_none*`, so it never deploys. Check that `out/blog/` holds no `_none` files
8. **Portrait**: the hero uses the pre-sized AVIF, WebP and JPEG files in `public/images/portrait/`, made from `src/assets/images/selfie.jpg` by `npm run generate-portrait`. Re-run it after replacing the photo. `selfie.jpg` is the build-time source and doesn't ship; the share image embeds `selfie-480.jpg`
9. **`next-env.d.ts`**: gitignored and untracked. `next dev` and `next build` write it, so don't commit it
10. **`favicon.ico`**: a PNG inside an ICO container, made from `src/app/icon.svg` by `npm run generate-favicons`
11. **CV PDF link**: `public/pdf/JBrittonCV.pdf` still links to `https://britton.app`. Fix it in the source document and replace the file (open)

## Do Not

- Add API routes or server actions — this is a static export
- Use `getServerSideProps` or `getStaticProps` — this is App Router (use `generateStaticParams`)
- Import from a `tailwind.config` file — it doesn't exist; Tailwind v4 uses `@theme` in CSS
- Add external icon libraries — keep SVGs inline for zero-dependency icons
- Add a database or CMS — content is file-based by design
- Use raw hex colours in components — use the semantic tokens (`text-accent`, `bg-surface`, etc.)
- Set `readingTime` in blog frontmatter — it's calculated automatically by `getReadingTime()`
- Import `lib/blog.ts`, `lib/rss.ts` or `lib/experience.ts` from a client component — they're `server-only`; put pure helpers in `lib/dates.ts`
## File Quick Reference

| Need to... | Look at... |
|---|---|
| Add a page | `src/app/` — create a directory with `page.tsx` |
| Add a component | `src/components/` — pick the right feature directory |
| Change site metadata | `src/lib/constants.ts` → `siteConfig` |
| Change a page's title, description or share card | `src/lib/metadata.ts` → `createPageMetadata()` |
| Change headers or caching | `public/_headers` |
| Change error monitoring | `src/instrumentation-client.ts` |
| Change the checks or the deploy | `.github/workflows/deploy.yml` |
| Change nav links | `src/lib/constants.ts` → `navItems` |
| Change social links | `src/lib/constants.ts` → `socialLinks` |
| Change colours | `src/styles/globals.css` → `@theme` block + `.dark` overrides |
| Add a blog post | `src/content/blog/` — new `.mdx` file with frontmatter |
| Add an MDX component | `src/components/blog/mdx/` — create component, add to `index.ts` |
| Update experience | `src/content/experience.json` |
| Update CV PDF | Replace `public/pdf/JBrittonCV.pdf` |
