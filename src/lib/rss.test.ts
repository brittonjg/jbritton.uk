import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// rss.ts memoises in a module-level promise, so every test imports a fresh copy.
async function load() {
  vi.resetModules();
  return (await import("./rss")).getSubstackPosts;
}

/** The excerpt of the first post the feed produces. */
async function firstExcerpt(): Promise<string> {
  const [post] = await (await load())();
  if (!post) throw new Error("expected the feed to produce a post");
  return post.excerpt;
}

interface ItemXml {
  title?: string;
  link?: string;
  pubDate?: string;
  description?: string;
}

function feed(items: ItemXml[]): string {
  const body = items
    .map(
      (i) =>
        "<item>" +
        (i.title === undefined ? "" : `<title>${i.title}</title>`) +
        (i.link === undefined ? "" : `<link>${i.link}</link>`) +
        (i.pubDate === undefined ? "" : `<pubDate>${i.pubDate}</pubDate>`) +
        (i.description === undefined
          ? ""
          : `<description>${i.description}</description>`) +
        "</item>",
    )
    .join("");
  return `<?xml version="1.0"?><rss version="2.0"><channel><title>Feed</title>${body}</channel></rss>`;
}

const GOOD: ItemXml = {
  title: "My First Post",
  link: "https://brittonj.substack.com/p/first",
  pubDate: "Fri, 15 Mar 2024 10:00:00 GMT",
  description: "This is the first post content preview.",
};

function respondWith(xml: string, init: ResponseInit = { status: 200 }) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(xml, init));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.stubEnv("RSS_REQUIRED", "");
  vi.stubEnv("ALLOW_RSS_FALLBACK", "");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("getSubstackPosts: parsing", () => {
  it("maps feed items to posts with ISO 8601 dates", async () => {
    respondWith(
      feed([
        GOOD,
        {
          title: "My Second Post",
          link: "https://brittonj.substack.com/p/second",
          pubDate: "Mon, 01 Apr 2024 12:00:00 +0100",
          description: "This is the second post content preview.",
        },
      ]),
    );

    const posts = await (await load())();
    expect(posts).toEqual([
      {
        title: "My First Post",
        link: "https://brittonj.substack.com/p/first",
        date: "2024-03-15T10:00:00.000Z",
        excerpt: "This is the first post content preview.",
      },
      {
        title: "My Second Post",
        link: "https://brittonj.substack.com/p/second",
        date: "2024-04-01T11:00:00.000Z",
        excerpt: "This is the second post content preview.",
      },
    ]);
    for (const post of posts) {
      expect(new Date(post.date).toISOString()).toBe(post.date);
    }
  });

  it("returns an empty array, without warning, when the feed has no items", async () => {
    respondWith(feed([]));
    expect(await (await load())()).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
  });

  it("requests the Substack feed with an 8 second timeout signal", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const fetchMock = respondWith(feed([GOOD]));

    await (await load())();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const call = fetchMock.mock.calls[0];
    if (!call) throw new Error("fetch was not called");
    const [url, init] = call;
    expect(url).toBe("https://brittonj.substack.com/feed");
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(timeout).toHaveBeenCalledWith(8_000);
  });

  it("identifies itself as a feed reader and asks for RSS", async () => {
    const fetchMock = respondWith(feed([GOOD]));

    await (await load())();

    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.headers?.["User-Agent"]).toMatch(/^Mozilla\/5\.0 \(compatible; jbritton\.uk-build/);
    expect(init?.headers?.Accept).toMatch(/^application\/rss\+xml/);
  });
});

describe("getSubstackPosts: link allowlist", () => {
  it("keeps https links on brittonj.substack.com, whatever the case", async () => {
    respondWith(
      feed([
        GOOD,
        { ...GOOD, title: "Upper", link: "https://BRITTONJ.substack.com/p/upper" },
      ]),
    );
    const posts = await (await load())();
    expect(posts.map((p) => p.link)).toEqual([
      "https://brittonj.substack.com/p/first",
      "https://brittonj.substack.com/p/upper",
    ]);
  });

  it.each([
    ["plain http", "http://brittonj.substack.com/p/x"],
    ["another host", "https://example.com/p/x"],
    ["another substack", "https://someoneelse.substack.com/p/x"],
    ["a longer host that starts with ours", "https://brittonj.substack.com.evil.com/p/x"],
    ["our host as a subdomain", "https://evil.brittonj.substack.com/p/x"],
    ["our host in the user info", "https://brittonj.substack.com@evil.com/p/x"],
    ["credentials on our host", "https://user:pw@brittonj.substack.com/p/x"],
    ["a non-default port", "https://brittonj.substack.com:8443/p/x"],
    ["a javascript: URL", "javascript:alert(1)"],
    ["a data: URL", "data:text/html,hi"],
    ["a protocol-relative URL", "//brittonj.substack.com/p/x"],
    ["a relative path", "/p/x"],
    ["not a URL", "not a url"],
  ])("drops an item that links to %s", async (_label, link) => {
    respondWith(feed([GOOD, { ...GOOD, title: "Bad", link }]));
    const posts = await (await load())();
    expect(posts.map((p) => p.title)).toEqual(["My First Post"]);
  });
});

describe("getSubstackPosts: invalid items", () => {
  it("drops items missing a title, a link or a valid date", async () => {
    respondWith(
      feed([
        { ...GOOD, title: undefined },
        { ...GOOD, title: "   " },
        { ...GOOD, title: "No link", link: undefined },
        { ...GOOD, title: "No date", pubDate: undefined },
        { ...GOOD, title: "Bad date", pubDate: "yesterday-ish" },
        { title: "Only a title" },
        {},
        { ...GOOD, title: "Survivor" },
      ]),
    );

    const posts = await (await load())();
    expect(posts.map((p) => p.title)).toEqual(["Survivor"]);
  });

  it("allows an item with no description, with an empty excerpt", async () => {
    respondWith(feed([{ ...GOOD, description: undefined }]));
    const posts = await (await load())();
    expect(posts).toHaveLength(1);
    expect(posts[0]?.excerpt).toBe("");
  });
});

describe("getSubstackPosts: excerpt", () => {
  it("leaves a short excerpt alone", async () => {
    respondWith(feed([{ ...GOOD, description: "Short and sweet." }]));
    expect(await firstExcerpt()).toBe("Short and sweet.");
  });

  it("truncates at a word boundary, adds an ellipsis and stays within 200 characters", async () => {
    const words = Array.from({ length: 80 }, (_, i) => `word${i}`);
    const description = words.join(" ");
    respondWith(feed([{ ...GOOD, description }]));

    const excerpt = await firstExcerpt();

    expect(excerpt.length).toBeLessThanOrEqual(200);
    expect(excerpt.endsWith("…")).toBe(true);
    const kept = excerpt.slice(0, -1).split(" ");
    // Every kept word is a whole word from the source, in order: no mid-word cut.
    expect(kept).toEqual(words.slice(0, kept.length));
    expect(kept.length).toBeGreaterThan(10);
  });

  it("doesn't leave trailing punctuation before the ellipsis", async () => {
    const description = `${"word ".repeat(38)}end, and then it goes on for a good while longer than the limit allows`;
    respondWith(feed([{ ...GOOD, description }]));
    const excerpt = await firstExcerpt();
    expect(excerpt).not.toMatch(/[,;:.\s]…$/);
  });

  it("hard-cuts a single word that is longer than the limit", async () => {
    respondWith(feed([{ ...GOOD, description: "A".repeat(300) }]));
    const excerpt = await firstExcerpt();
    expect(excerpt).toBe(`${"A".repeat(199)}…`);
    expect(excerpt).toHaveLength(200);
  });

  it("collapses whitespace and newlines", async () => {
    respondWith(feed([{ ...GOOD, description: "one\n\n  two\tthree" }]));
    expect(await firstExcerpt()).toBe("one two three");
  });
});

describe("getSubstackPosts: memoisation", () => {
  it("fetches once however many times it's called", async () => {
    const fetchMock = respondWith(feed([GOOD]));
    const getSubstackPosts = await load();

    const [a, b] = await Promise.all([getSubstackPosts(), getSubstackPosts()]);
    const c = await getSubstackPosts();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
    expect(a).toBe(c);
  });

  it("shares a failure too: one fetch, one warning", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", fetchMock);
    const getSubstackPosts = await load();

    await getSubstackPosts();
    await getSubstackPosts();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe("getSubstackPosts: failure policy", () => {
  const failures: Array<[string, () => void, RegExp]> = [
    [
      "a network error",
      () => vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline"))),
      /offline/,
    ],
    [
      "a non-2xx response",
      () => respondWith("Service Unavailable", { status: 503, statusText: "Service Unavailable" }),
      /HTTP 503/,
    ],
    [
      "a timeout",
      () =>
        vi.stubGlobal(
          "fetch",
          vi
            .fn()
            .mockRejectedValue(
              new DOMException("The operation was aborted due to timeout", "TimeoutError"),
            ),
        ),
      /timed out after 8s/,
    ],
    ["malformed XML", () => respondWith("<rss><channel>"), /./],
  ];

  describe.each(failures)("on %s", (_label, arrange, message) => {
    it("warns and returns [] when RSS_REQUIRED isn't set", async () => {
      arrange();
      expect(await (await load())()).toEqual([]);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toMatch(message);
      expect(warn.mock.calls[0][0]).toContain("Building without Substack posts");
    });

    it("throws when RSS_REQUIRED=1", async () => {
      vi.stubEnv("RSS_REQUIRED", "1");
      arrange();
      const promise = (await load())();
      await expect(promise).rejects.toThrow(/Substack RSS fetch failed/);
      await expect(promise).rejects.toThrow(message);
      await expect(promise).rejects.toThrow(/RSS_REQUIRED=1/);
      await expect(promise).rejects.toThrow(/ALLOW_RSS_FALLBACK=1/);
      expect(warn).not.toHaveBeenCalled();
    });

    it("warns and returns [] when RSS_REQUIRED=1 and ALLOW_RSS_FALLBACK=1", async () => {
      vi.stubEnv("RSS_REQUIRED", "1");
      vi.stubEnv("ALLOW_RSS_FALLBACK", "1");
      arrange();
      expect(await (await load())()).toEqual([]);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });

  it("only treats RSS_REQUIRED=1 as required, not other values", async () => {
    vi.stubEnv("RSS_REQUIRED", "true");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await (await load())()).toEqual([]);
  });

  it("keeps the original error as the cause", async () => {
    vi.stubEnv("RSS_REQUIRED", "1");
    const original = new Error("offline");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(original));
    await expect((await load())()).rejects.toMatchObject({ cause: original });
  });

  it("doesn't throw for a good fetch even when RSS_REQUIRED=1", async () => {
    vi.stubEnv("RSS_REQUIRED", "1");
    respondWith(feed([GOOD]));
    expect(await (await load())()).toHaveLength(1);
    expect(warn).not.toHaveBeenCalled();
  });
});
