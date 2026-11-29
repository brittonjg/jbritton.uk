import type { Metadata } from "next";
import { siteConfig } from "@/lib/constants";

/** Share image: rendered once at build time by `src/app/opengraph-image.tsx`
 * and used for both Open Graph and X/Twitter. */
export const shareImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${siteConfig.name} — ${siteConfig.role}`,
} as const;

export const homeTitle = `${siteConfig.name} — ${siteConfig.jobTitle}`;

interface PageMetadataInput {
  /** Page title. The layout's template adds " | James Britton". Use
   * `{ absolute }` to skip the template (home page). */
  title: string | { absolute: string };
  description: string;
  /** Site-relative path, e.g. "/blog". Sets the canonical URL and `og:url`.
   * Leave it out where no single URL applies (the 404 page). */
  path?: string;
  type?: "website" | "article";
  /** Articles only: ISO date, e.g. "2026-05-01". */
  publishedTime?: string;
  /** Articles only. */
  tags?: string[];
}

/**
 * Every route builds its metadata here, so title, description, canonical,
 * Open Graph and Twitter always agree. Next.js replaces `openGraph` and
 * `twitter` rather than merging them, so each page has to carry the share
 * image itself.
 */
export function createPageMetadata({
  title,
  description,
  path,
  type = "website",
  publishedTime,
  tags,
}: PageMetadataInput): Metadata {
  const shareTitle =
    typeof title === "string" ? `${title} | ${siteConfig.name}` : title.absolute;

  const common = {
    title: shareTitle,
    description,
    ...(path !== undefined && { url: path }),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    images: [shareImage],
  };

  const openGraph: NonNullable<Metadata["openGraph"]> =
    type === "article"
      ? { type: "article", ...common, publishedTime, tags }
      : { type: "website", ...common };

  return {
    title,
    description,
    ...(path !== undefined && { alternates: { canonical: path } }),
    openGraph,
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [shareImage],
    },
  };
}
