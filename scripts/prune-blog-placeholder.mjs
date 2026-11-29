// Runs after `next build` (npm's postbuild hook).
//
// Next fails a static export when generateStaticParams() returns no routes, so
// while every local post is a draft, /blog/[slug] returns one placeholder slug
// (NO_POSTS_PLACEHOLDER_SLUG in src/app/blog/[slug]/page.tsx). Its page is a
// not-found page, but Cloudflare would serve it with HTTP 200, so delete it
// from out/ before deploy. Once a post is published, there's nothing to prune.
import { rmSync } from "node:fs";
import { join } from "node:path";

const PLACEHOLDER_SLUG = "_none";
const blogDir = join(import.meta.dirname, "..", "out", "blog");

for (const name of [PLACEHOLDER_SLUG, `${PLACEHOLDER_SLUG}.html`, `${PLACEHOLDER_SLUG}.txt`]) {
  rmSync(join(blogDir, name), { recursive: true, force: true });
}
