import "server-only";

const SUBSTACK_URL = "https://brittonj.substack.com/feed";
const SUBSTACK_HOST = "brittonj.substack.com";
const FETCH_TIMEOUT_MS = 8_000;
const EXCERPT_MAX_LENGTH = 200;
// Identify the build as a feed reader and ask for RSS. Substack still answers
// 403 to GitHub's runners with these headers (December 2026): it blocks the
// network, not the client, so CI relies on ALLOW_RSS_FALLBACK until there's
// another route to the feed.
const FETCH_HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; jbritton.uk-build/1.0; +https://jbritton.uk)",
  Accept: "application/rss+xml, application/xml;q=0.9, text/xml;q=0.8",
};

export interface SubstackPost {
  title: string;
  link: string;
  /** ISO 8601, e.g. 2024-03-15T10:00:00.000Z */
  date: string;
  excerpt: string;
}

interface FeedItem {
  title?: string;
  link?: string;
  isoDate?: string;
  pubDate?: string;
  contentSnippet?: string;
}

// One fetch per build: `/` and `/blog` both call getSubstackPosts().
let cached: Promise<SubstackPost[]> | undefined;

/**
 * Posts from the Substack feed, newest first as the feed lists them.
 *
 * If the fetch fails the result depends on the environment:
 * - `RSS_REQUIRED=1` (deploy builds) throws, so a bad fetch can't silently
 *   publish a site with no Substack posts. `ALLOW_RSS_FALLBACK=1` overrides it.
 * - Otherwise it warns and returns `[]`, so local builds work offline.
 */
export function getSubstackPosts(): Promise<SubstackPost[]> {
  cached ??= loadSubstackPosts();
  return cached;
}

async function loadSubstackPosts(): Promise<SubstackPost[]> {
  try {
    const response = await fetch(SUBSTACK_URL, {
      headers: FETCH_HEADERS,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`.trim());
    }
    const xml = await response.text();

    const Parser = (await import("rss-parser")).default;
    const feed = await new Parser().parseString(xml);

    const posts = (feed.items ?? []).flatMap((item) => {
      const post = toPost(item);
      return post ? [post] : [];
    });
    // Logged on every build, so the CI log shows whether the feed was read.
    console.info(`Substack RSS: ${posts.length} posts from ${SUBSTACK_URL}.`);
    return posts;
  } catch (error) {
    return handleFailure(error);
  }
}

function handleFailure(error: unknown): SubstackPost[] {
  const reason =
    error instanceof Error && error.name === "TimeoutError"
      ? `timed out after ${FETCH_TIMEOUT_MS / 1000}s`
      : error instanceof Error
        ? error.message
        : String(error);
  const required =
    process.env.RSS_REQUIRED === "1" && process.env.ALLOW_RSS_FALLBACK !== "1";

  if (required) {
    throw new Error(
      `Substack RSS fetch failed (${reason}) from ${SUBSTACK_URL}. ` +
        "RSS_REQUIRED=1 is set, so the build stops rather than publish without Substack posts. " +
        "Set ALLOW_RSS_FALLBACK=1 to build without them.",
      { cause: error },
    );
  }

  console.warn(
    `Substack RSS fetch failed (${reason}) from ${SUBSTACK_URL}. Building without Substack posts.`,
  );
  return [];
}

/** Maps a feed item to a post, or `null` if it's missing a field or links off-site. */
function toPost(item: FeedItem): SubstackPost | null {
  const title = item.title?.trim();
  const link = toSubstackLink(item.link);
  const date = toIsoDate(item.isoDate ?? item.pubDate);
  if (!title || !link || !date) return null;

  return {
    title,
    link,
    date,
    excerpt: truncateAtWord(item.contentSnippet ?? "", EXCERPT_MAX_LENGTH),
  };
}

/** Only `https://brittonj.substack.com/...` links pass. Stops a poisoned feed linking elsewhere. */
function toSubstackLink(link: string | undefined): string | null {
  if (!link) return null;
  try {
    const url = new URL(link);
    const ok =
      url.protocol === "https:" &&
      url.host === SUBSTACK_HOST &&
      url.username === "" &&
      url.password === "";
    return ok ? url.href : null;
  } catch {
    return null;
  }
}

function toIsoDate(value: string | undefined): string | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

/** Cuts at the last space inside the limit and adds "…". The result never exceeds `max`. */
function truncateAtWord(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;

  const room = max - 1; // leave space for the ellipsis
  const lastSpace = clean.lastIndexOf(" ", room);
  const cut = lastSpace > 0 ? clean.slice(0, lastSpace) : clean.slice(0, room);
  return `${cut.replace(/[\s,;:.\-–—]+$/, "")}…`;
}
