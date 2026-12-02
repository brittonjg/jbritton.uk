import { describe, expect, it } from "vitest";
import { createPageMetadata, homeTitle, shareImage } from "@/lib/metadata";
import { siteConfig } from "@/lib/constants";

describe("createPageMetadata", () => {
  const page = createPageMetadata({
    title: "Writing",
    description: "Posts.",
    path: "/blog",
  });

  it("sets the canonical from the path", () => {
    expect(page.alternates?.canonical).toBe("/blog");
  });

  it("gives Open Graph its own title, description and url", () => {
    expect(page.openGraph).toMatchObject({
      type: "website",
      title: `Writing | ${siteConfig.name}`,
      description: "Posts.",
      url: "/blog",
      siteName: siteConfig.name,
      locale: "en_GB",
    });
  });

  it("carries the share image on Open Graph and Twitter", () => {
    expect(page.openGraph?.images).toEqual([shareImage]);
    expect(page.twitter?.images).toEqual([shareImage]);
    expect(page.twitter).toMatchObject({
      card: "summary_large_image",
      title: `Writing | ${siteConfig.name}`,
      description: "Posts.",
    });
  });

  it("uses an absolute title as is, without the site name", () => {
    const home = createPageMetadata({
      title: { absolute: homeTitle },
      description: "Home.",
      path: "/",
    });
    expect(home.title).toEqual({ absolute: homeTitle });
    expect(home.openGraph).toMatchObject({ title: homeTitle });
    expect(home.twitter).toMatchObject({ title: homeTitle });
  });

  it("adds published time and tags for articles", () => {
    const post = createPageMetadata({
      title: "Hello",
      description: "A post.",
      path: "/blog/hello",
      type: "article",
      publishedTime: "2026-05-01",
      tags: ["leadership", "teams"],
    });
    expect(post.openGraph).toMatchObject({
      type: "article",
      publishedTime: "2026-05-01",
      tags: ["leadership", "teams"],
      url: "/blog/hello",
    });
    expect(post.openGraph?.images).toEqual([shareImage]);
  });

  it("leaves out article fields on website pages", () => {
    expect(page.openGraph).not.toHaveProperty("publishedTime");
    expect(page.openGraph).not.toHaveProperty("tags");
  });

  it("sets no canonical or url when there is no path", () => {
    const notFound = createPageMetadata({
      title: "Page not found",
      description: "Gone.",
    });
    expect(notFound.alternates).toBeUndefined();
    expect(notFound.openGraph).not.toHaveProperty("url");
    expect(notFound.openGraph?.images).toEqual([shareImage]);
  });
});
