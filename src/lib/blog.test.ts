import fs from "fs";
import { fileURLToPath } from "url";
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getAllBlogPosts,
  getAllPosts,
  getAllSlugs,
  getPostBySlug,
  getReadingTime,
  parsePost,
} from "./blog";
import { getSubstackPosts } from "@/lib/rss";

vi.mock("@/lib/rss", () => ({
  getSubstackPosts: vi.fn(),
}));

// Real .mdx files, parsed by the real gray-matter. Only the rss module is mocked.
const FIXTURES = fileURLToPath(new URL("./__fixtures__/blog", import.meta.url));
const INVALID = fileURLToPath(
  new URL("./__fixtures__/blog-invalid", import.meta.url),
);
const MISSING_DIR = "/definitely/not/a/real/content/dir";

function parseInvalid(filename: string) {
  return parsePost(filename, fs.readFileSync(`${INVALID}/${filename}`, "utf-8"));
}

describe("getReadingTime", () => {
  it("calculates reading time at 200 wpm", () => {
    const words = Array(400).fill("word").join(" ");
    expect(getReadingTime(words)).toBe(2);
  });

  it("returns a minimum of 1 minute", () => {
    expect(getReadingTime("short")).toBe(1);
  });

  it("rounds up to the next minute", () => {
    const words = Array(201).fill("word").join(" ");
    expect(getReadingTime(words)).toBe(2);
  });

  it("handles empty content", () => {
    expect(getReadingTime("")).toBe(1);
  });

  it("doesn't count fenced code blocks", () => {
    const code = Array(600).fill("token").join(" ");
    expect(getReadingTime(`Ten words of prose.\n\n\`\`\`ts\n${code}\n\`\`\`\n`)).toBe(1);
    expect(getReadingTime(`~~~\n${code}\n~~~`)).toBe(1);
  });

  it("doesn't count an unclosed fence or anything after it", () => {
    const code = Array(600).fill("token").join(" ");
    expect(getReadingTime(`Prose.\n\n\`\`\`ts\n${code}`)).toBe(1);
  });

  it("doesn't count inline code", () => {
    const inline = Array(250).fill("`token`").join(" ");
    expect(getReadingTime(inline)).toBe(1);
  });

  it("doesn't count JSX or HTML tags, but counts the words between them", () => {
    const tags = Array(250).fill('<Callout type="note">').join("");
    expect(getReadingTime(tags)).toBe(1);

    const words = Array(201).fill("<b>word</b>").join(" ");
    expect(getReadingTime(words)).toBe(2);
  });

  it("keeps words either side of a tag apart", () => {
    // 200 words, each split by a tag with no whitespace: still 200 words.
    const joined = Array(200).fill("word").join("<br/>");
    expect(getReadingTime(joined)).toBe(1);
    expect(getReadingTime(`${joined}<br/>extra`)).toBe(2);
  });
});

describe("parsePost", () => {
  it("parses real YAML frontmatter and adds reading time", () => {
    const post = parsePost(
      "new-post.mdx",
      fs.readFileSync(`${FIXTURES}/new-post.mdx`, "utf-8"),
    );
    expect(post.slug).toBe("new-post");
    expect(post.frontmatter).toEqual({
      title: "New Post",
      date: "2024-06-01",
      excerpt: "The newest published fixture.",
      tags: ["test", "fixture"],
      published: true,
      coverImage: "cover.png",
      readingTime: 1,
    });
    expect(post.content).toContain("Real prose here");
  });

  it("normalises an unquoted YAML date (a JS Date) to YYYY-MM-DD", () => {
    const post = parsePost(
      "old-post.mdx",
      fs.readFileSync(`${FIXTURES}/old-post.mdx`, "utf-8"),
    );
    expect(post.frontmatter.date).toBe("2023-01-15");
    expect(typeof post.frontmatter.date).toBe("string");
  });

  it("returns drafts so callers can filter them", () => {
    const post = parsePost(
      "draft-post.mdx",
      fs.readFileSync(`${FIXTURES}/draft-post.mdx`, "utf-8"),
    );
    expect(post.frontmatter.published).toBe(false);
  });

  describe("validation errors name the file", () => {
    it("missing title", () => {
      expect(() => parseInvalid("missing-title.mdx")).toThrow(
        /missing-title\.mdx: frontmatter "title" is required/,
      );
    });

    it("no frontmatter block at all", () => {
      expect(() => parseInvalid("no-frontmatter.mdx")).toThrow(
        /no-frontmatter\.mdx: frontmatter/,
      );
    });

    it("tags that aren't a list", () => {
      expect(() => parseInvalid("tags-not-list.mdx")).toThrow(
        /tags-not-list\.mdx: frontmatter "tags" is required and must be a list of strings/,
      );
    });

    it("tags with a non-string in them", () => {
      expect(() => parseInvalid("mixed-tags.mdx")).toThrow(
        /mixed-tags\.mdx: frontmatter "tags"/,
      );
    });

    it('published as a string ("false" is truthy)', () => {
      expect(() => parseInvalid("published-string.mdx")).toThrow(
        /published-string\.mdx: frontmatter "published" is required and must be true or false/,
      );
    });

    it("a date that doesn't exist", () => {
      expect(() => parseInvalid("bad-date.mdx")).toThrow(
        /bad-date\.mdx: frontmatter "date" must be a real YYYY-MM-DD date \(got "2024-02-31"\)/,
      );
    });

    it("a file name that isn't a valid slug", () => {
      const source = fs.readFileSync(`${FIXTURES}/new-post.mdx`, "utf-8");
      expect(() => parsePost("Bad_Name.mdx", source)).toThrow(
        /Bad_Name\.mdx: file name must match/,
      );
    });
  });
});

describe("getAllSlugs", () => {
  it("lists published posts only, never drafts", () => {
    const slugs = getAllSlugs(FIXTURES);
    expect(slugs).toContain("new-post");
    expect(slugs).toContain("old-post");
    expect(slugs).not.toContain("draft-post");
    expect(slugs).toHaveLength(2);
  });

  it("returns an empty array when the content directory doesn't exist", () => {
    expect(getAllSlugs(MISSING_DIR)).toEqual([]);
  });

  it("parses every real post and lists none of the real drafts", () => {
    const contentDir = fileURLToPath(
      new URL("../content/blog", import.meta.url),
    );
    const posts = fs
      .readdirSync(contentDir)
      .filter((f) => f.endsWith(".mdx"))
      .map((f) =>
        parsePost(f, fs.readFileSync(`${contentDir}/${f}`, "utf-8")),
      );
    const drafts = posts.filter((p) => !p.frontmatter.published);
    const published = posts.filter((p) => p.frontmatter.published);

    const slugs = getAllSlugs();
    for (const draft of drafts) expect(slugs).not.toContain(draft.slug);
    expect([...slugs].sort()).toEqual(published.map((p) => p.slug).sort());
  });
});

describe("getAllPosts", () => {
  it("returns an empty array when the content directory doesn't exist", () => {
    expect(getAllPosts(MISSING_DIR)).toEqual([]);
  });

  it("excludes drafts and skips files that aren't .mdx", () => {
    const titles = getAllPosts(FIXTURES).map((p) => p.frontmatter.title);
    expect(titles).not.toContain("Draft Post");
    expect(titles).toHaveLength(2);
  });

  it("sorts posts by date descending", () => {
    const titles = getAllPosts(FIXTURES).map((p) => p.frontmatter.title);
    expect(titles).toEqual(["New Post", "Old Post"]);
  });

  it("throws, naming the file, when any file in the directory is invalid", () => {
    expect(() => getAllPosts(INVALID)).toThrow(/\.mdx: /);
  });
});

describe("getPostBySlug", () => {
  it("returns a published post", () => {
    const post = getPostBySlug("new-post", FIXTURES);
    expect(post?.slug).toBe("new-post");
    expect(post?.frontmatter.title).toBe("New Post");
    expect(post?.frontmatter.readingTime).toBeGreaterThanOrEqual(1);
  });

  it("returns null for a draft", () => {
    expect(getPostBySlug("draft-post", FIXTURES)).toBeNull();
  });

  it("returns null when no file matches", () => {
    expect(getPostBySlug("no-such-post", FIXTURES)).toBeNull();
  });

  it.each([
    "../blog-invalid/missing-title",
    "../../etc/passwd",
    "New-Post",
    "new_post",
    "new post",
    "new-post.mdx",
    "",
    "_none",
  ])("returns null for the bad slug %j", (slug) => {
    expect(getPostBySlug(slug, FIXTURES)).toBeNull();
  });

  it("doesn't touch the file system for a bad slug", () => {
    const exists = vi.spyOn(fs, "existsSync");
    getPostBySlug("../secret", FIXTURES);
    expect(exists).not.toHaveBeenCalled();
    exists.mockRestore();
  });
});

describe("getAllBlogPosts", () => {
  beforeEach(() => {
    vi.mocked(getSubstackPosts).mockReset();
  });

  it("returns local posts only when Substack returns empty", async () => {
    vi.mocked(getSubstackPosts).mockResolvedValue([]);

    const posts = await getAllBlogPosts(FIXTURES);
    expect(posts.map((p) => p.source)).toEqual(["local", "local"]);
    expect(posts[0]).toMatchObject({
      source: "local",
      slug: "new-post",
      title: "New Post",
      date: "2024-06-01",
      readingTime: 1,
    });
  });

  it("returns Substack posts only when no local MDX files exist", async () => {
    vi.mocked(getSubstackPosts).mockResolvedValue([
      {
        title: "Substack Post",
        link: "https://brittonj.substack.com/p/test",
        date: "2024-04-01T00:00:00.000Z",
        excerpt: "substack",
      },
    ]);

    const posts = await getAllBlogPosts(MISSING_DIR);
    expect(posts).toHaveLength(1);
    expect(posts[0]?.source).toBe("substack");
    expect(posts[0]?.title).toBe("Substack Post");
  });

  it("merges and sorts mixed posts by date descending", async () => {
    vi.mocked(getSubstackPosts).mockResolvedValue([
      {
        title: "Middle Substack Post",
        link: "https://brittonj.substack.com/p/middle",
        date: "2024-01-01T09:30:00.000Z",
        excerpt: "substack",
      },
    ]);

    const posts = await getAllBlogPosts(FIXTURES);
    expect(posts.map((p) => p.title)).toEqual([
      "New Post",
      "Middle Substack Post",
      "Old Post",
    ]);
  });

  it("returns an empty array when both sources are empty", async () => {
    vi.mocked(getSubstackPosts).mockResolvedValue([]);
    expect(await getAllBlogPosts(MISSING_DIR)).toEqual([]);
  });

  it("lets a failed required Substack fetch fail the build", async () => {
    vi.mocked(getSubstackPosts).mockRejectedValue(new Error("rss is down"));
    await expect(getAllBlogPosts(FIXTURES)).rejects.toThrow("rss is down");
  });
});
