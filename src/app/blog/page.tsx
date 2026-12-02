import type { Metadata } from "next";
import Container from "@/components/layout/Container";
import PostList from "@/components/blog/PostList";
import { getAllBlogPosts } from "@/lib/blog";
import { createPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "Writing",
  description:
    "Writing about engineering leadership, technology, and building teams.",
  path: "/blog",
});

export default async function BlogPage() {
  const posts = await getAllBlogPosts();

  return (
    <Container>
      <section className="py-16">
        <h1 className="font-display text-heading-2 text-text-primary sm:text-heading-1">Writing</h1>
        <div className="mt-8">
          <PostList posts={posts} />
        </div>
      </section>
    </Container>
  );
}
