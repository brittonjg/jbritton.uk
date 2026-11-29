/**
 * Frontmatter as authored in an .mdx file, after validation. YAML turns an
 * unquoted `date: 2026-02-26` into a JS `Date`, so `date` can be either.
 */
export interface RawFrontmatter {
  title: string;
  date: string | Date;
  excerpt: string;
  tags: string[];
  published: boolean;
  coverImage?: string;
}

/** Frontmatter on a parsed post: `date` is always `YYYY-MM-DD`. */
export interface Frontmatter {
  title: string;
  date: string;
  excerpt: string;
  tags: string[];
  published: boolean;
  coverImage?: string;
  readingTime: number;
}

export interface Post {
  slug: string;
  frontmatter: Frontmatter;
  content: string;
}

export interface LocalBlogPost {
  source: "local";
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  tags: string[];
  readingTime: number;
}

export interface SubstackBlogPost {
  source: "substack";
  title: string;
  link: string;
  date: string;
  excerpt: string;
}

export type BlogPost = LocalBlogPost | SubstackBlogPost;
