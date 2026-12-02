import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import Container from "@/components/layout/Container";
import Tag from "@/components/ui/Tag";
import TextLink from "@/components/ui/TextLink";
import { mdxComponents } from "@/components/blog/mdx";
import { getAllSlugs, getPostBySlug } from "@/lib/blog";
import { formatDate } from "@/lib/dates";
import { createPageMetadata } from "@/lib/metadata";
import JsonLd from "@/components/seo/JsonLd";
import { blogPostingStructuredData } from "@/components/seo/structuredData";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

/*
 * Next fails a static export when generateStaticParams() returns [] ("at least
 * one route must be generated"), which is the case while every post is a
 * draft. So with no published posts we return one placeholder slug. It can't
 * match a real post: slugs are [a-z0-9-]+, so getPostBySlug("_none") is null
 * and the page renders notFound() (a noindex page at /blog/_none; the sitemap
 * and the blog list never link it). Drafts get no page at all. Once a post is
 * published the placeholder disappears.
 */
const NO_POSTS_PLACEHOLDER_SLUG = "_none";

export function generateStaticParams() {
  const slugs = getAllSlugs();
  return (slugs.length > 0 ? slugs : [NO_POSTS_PLACEHOLDER_SLUG]).map(
    (slug) => ({ slug }),
  );
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};

  return createPageMetadata({
    title: post.frontmatter.title,
    description: post.frontmatter.excerpt,
    path: `/blog/${slug}`,
    type: "article",
    publishedTime: post.frontmatter.date,
    tags: post.frontmatter.tags,
  });
}

export default async function BlogPost({ params }: PageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) notFound();

  return (
    <Container>
      <JsonLd
        data={blogPostingStructuredData({
          slug,
          title: post.frontmatter.title,
          excerpt: post.frontmatter.excerpt,
          date: post.frontmatter.date,
          tags: post.frontmatter.tags,
        })}
      />
      <article className="py-16">
        <TextLink href="/blog" arrow="back">
          Back to writing
        </TextLink>

        <header className="mt-8">
          <h1 className="font-display text-heading-2 text-text-primary sm:text-heading-1">
            {post.frontmatter.title}
          </h1>
          <div className="mt-4 flex items-center gap-2 text-meta text-text-tertiary">
            <time dateTime={post.frontmatter.date}>
              {formatDate(post.frontmatter.date)}
            </time>
            <span aria-hidden="true">&middot;</span>
            <span>{post.frontmatter.readingTime} min read</span>
          </div>
          {post.frontmatter.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {post.frontmatter.tags.map((tag) => (
                <Tag key={tag} label={tag} />
              ))}
            </div>
          )}
        </header>

        <hr className="my-8 border-border" />

        <div className="prose prose-neutral prose-lg max-w-none dark:prose-invert prose-headings:font-display prose-headings:tracking-tight prose-p:leading-relaxed prose-a:text-accent prose-a:no-underline prose-a:hover:text-accent-hover prose-blockquote:border-accent-decor prose-blockquote:not-italic">
          <MDXRemote
            source={post.content}
            components={mdxComponents}
            options={{
              mdxOptions: {
                remarkPlugins: [remarkGfm],
              },
            }}
          />
        </div>
      </article>
    </Container>
  );
}
