import { siteConfig, socialLinks } from "@/lib/constants";

const personId = `${siteConfig.url}/#person`;
const websiteId = `${siteConfig.url}/#website`;

const personRef = { "@type": "Person", "@id": personId, name: siteConfig.name };

/** Person and WebSite for the home page, as one linked graph. */
export function siteStructuredData() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": personId,
        name: siteConfig.name,
        url: siteConfig.url,
        image: `${siteConfig.url}/images/portrait/selfie-480.jpg`,
        jobTitle: siteConfig.jobTitle,
        worksFor: {
          "@type": "Organization",
          name: siteConfig.company,
          url: siteConfig.companyUrl,
        },
        description: siteConfig.description,
        sameAs: socialLinks.map((link) => link.url),
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: siteConfig.name,
        url: siteConfig.url,
        inLanguage: "en-GB",
        publisher: personRef,
      },
    ],
  };
}

interface BlogPostingInput {
  slug: string;
  title: string;
  excerpt: string;
  /** YYYY-MM-DD */
  date: string;
  tags: string[];
}

export function blogPostingStructuredData(post: BlogPostingInput) {
  const url = `${siteConfig.url}/blog/${post.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.date,
    url,
    mainEntityOfPage: url,
    image: `${siteConfig.url}/opengraph-image`,
    keywords: post.tags.join(", "),
    inLanguage: "en-GB",
    author: { ...personRef, url: siteConfig.url },
  };
}
