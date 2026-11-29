import type { MetadataRoute } from "next";
import { getAllPosts } from "@/lib/blog";
import { siteConfig } from "@/lib/constants";

export const dynamic = "force-static";

// `lastModified` has to mean something and has to be the same on every build,
// or the sitemap changes (and tells crawlers everything changed) on each
// deploy. Posts use their publish date. The static pages have no honest
// modified date, so they leave it out.
export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();

  const blogEntries = posts.map((post) => ({
    url: `${siteConfig.url}/blog/${post.slug}`,
    lastModified: new Date(post.frontmatter.date),
  }));

  return [
    { url: siteConfig.url },
    { url: `${siteConfig.url}/blog` },
    { url: `${siteConfig.url}/experience` },
    { url: `${siteConfig.url}/cv` },
    ...blogEntries,
  ];
}
