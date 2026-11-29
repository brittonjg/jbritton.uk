import "server-only";
import fs from "fs";
import path from "path";
import matter from "gray-matter";
import type { Post, RawFrontmatter, BlogPost } from "@/types/blog";
import { getSubstackPosts } from "@/lib/rss";

const CONTENT_DIR = path.join(process.cwd(), "src/content/blog");

/** Slugs are file names, and they end up in URLs and file paths. */
const SLUG_PATTERN = /^[a-z0-9-]+$/;
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Slugs of published posts. Drafts are left out, so no page is built for them. */
export function getAllSlugs(dir: string = CONTENT_DIR): string[] {
  return getAllPosts(dir).map((post) => post.slug);
}

/** Published posts, newest first. Every .mdx file is validated, drafts included. */
export function getAllPosts(dir: string = CONTENT_DIR): Post[] {
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .filter((filename) => filename.endsWith(".mdx"))
    .sort()
    .map((filename) =>
      parsePost(filename, fs.readFileSync(path.join(dir, filename), "utf-8")),
    )
    .filter((post) => post.frontmatter.published)
    .sort((a, b) => b.frontmatter.date.localeCompare(a.frontmatter.date));
}

/** A published post, or `null` for a draft, a missing file or a slug that isn't `[a-z0-9-]+`. */
export function getPostBySlug(
  slug: string,
  dir: string = CONTENT_DIR,
): Post | null {
  if (!SLUG_PATTERN.test(slug)) return null;

  const filename = `${slug}.mdx`;
  const filePath = path.join(dir, filename);
  if (!fs.existsSync(filePath)) return null;

  const post = parsePost(filename, fs.readFileSync(filePath, "utf-8"));
  return post.frontmatter.published ? post : null;
}

/**
 * Parses and validates one .mdx file. Throws an error that names the file if
 * the file name or the frontmatter is wrong. Returns drafts too: check
 * `frontmatter.published`.
 */
export function parsePost(filename: string, source: string): Post {
  const slug = filename.replace(/\.mdx$/, "");
  if (!SLUG_PATTERN.test(slug)) {
    throw new Error(
      `${filename}: file name must match ${SLUG_PATTERN} (lowercase letters, digits and hyphens)`,
    );
  }

  const { data, content } = matter(source);
  const raw = validateFrontmatter(data, filename);

  return {
    slug,
    frontmatter: {
      ...raw,
      date: toDay(raw.date, filename),
      readingTime: getReadingTime(content),
    },
    content,
  };
}

function validateFrontmatter(data: unknown, filename: string): RawFrontmatter {
  const fm = (typeof data === "object" && data !== null ? data : {}) as Record<
    string,
    unknown
  >;
  const fail = (problem: string): never => {
    throw new Error(`${filename}: frontmatter ${problem}`);
  };
  const text = (key: string): string => {
    const value = fm[key];
    return typeof value === "string" && value.trim() !== ""
      ? value
      : fail(`"${key}" is required and must be a non-empty string`);
  };

  const { date, tags, published, coverImage } = fm;

  if (typeof published !== "boolean") {
    fail(`"published" is required and must be true or false (without quotes)`);
  }
  if (!(typeof date === "string" || date instanceof Date)) {
    fail(`"date" is required and must be a YYYY-MM-DD date`);
  }
  if (
    !Array.isArray(tags) ||
    !tags.every((tag) => typeof tag === "string" && tag !== "")
  ) {
    fail(`"tags" is required and must be a list of strings`);
  }
  if (coverImage !== undefined && typeof coverImage !== "string") {
    fail(`"coverImage" must be a string when present`);
  }

  return {
    title: text("title"),
    date: date as string | Date,
    excerpt: text("excerpt"),
    tags: tags as string[],
    published: published as boolean,
    coverImage: coverImage as string | undefined,
  };
}

/** Normalises a frontmatter date to `YYYY-MM-DD`. YAML hands unquoted dates over as `Date` objects (UTC midnight). */
function toDay(date: string | Date, filename: string): string {
  if (date instanceof Date) {
    if (Number.isNaN(date.getTime())) {
      throw new Error(`${filename}: frontmatter "date" is not a valid date`);
    }
    return date.toISOString().slice(0, 10);
  }

  const match = ISO_DAY.exec(date);
  const [, year, month, day] = match ?? [];
  const real =
    match !== null &&
    new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
      .toISOString()
      .startsWith(date);
  if (!real) {
    throw new Error(
      `${filename}: frontmatter "date" must be a real YYYY-MM-DD date (got "${date}")`,
    );
  }
  return date;
}

export function getReadingTime(content: string): number {
  const wordsPerMinute = 200;
  const prose = content
    .replace(/(```|~~~)[\s\S]*?(\1|$)/g, " ") // fenced code, even if unclosed
    .replace(/`[^`\n]*`/g, " ") // inline code
    .replace(/<\/?[A-Za-z][^>]*>/g, " "); // JSX and HTML tags
  const words = prose.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / wordsPerMinute));
}

export async function getAllBlogPosts(
  dir: string = CONTENT_DIR,
): Promise<BlogPost[]> {
  const [localPosts, substackPosts] = await Promise.all([
    Promise.resolve(getAllPosts(dir)),
    getSubstackPosts(),
  ]);

  const local: BlogPost[] = localPosts.map((post) => ({
    source: "local" as const,
    slug: post.slug,
    title: post.frontmatter.title,
    date: post.frontmatter.date,
    excerpt: post.frontmatter.excerpt,
    tags: post.frontmatter.tags,
    readingTime: post.frontmatter.readingTime,
  }));

  const substack: BlogPost[] = substackPosts.map((post) => ({
    source: "substack" as const,
    title: post.title,
    link: post.link,
    date: post.date,
    excerpt: post.excerpt,
  }));

  return [...local, ...substack].sort(
    (a, b) => Date.parse(b.date) - Date.parse(a.date),
  );
}
