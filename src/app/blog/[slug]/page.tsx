import { notFound } from "next/navigation";
import Link from "next/link";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { blogPosts } from "@/db/schema";
import { SITE_NAME, SITE_URL } from "@/lib/constants";
import { ArrowLeft } from "lucide-react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post] = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), eq(blogPosts.status, "published")))
    .limit(1);

  if (!post) return { title: "Post Not Found" };

  const title = post.metaTitle || post.title;
  const description = post.metaDescription || post.excerpt || post.title;
  const url = `${SITE_URL}/blog/${post.slug}`;

  return {
    title,
    description,
    authors: post.authorName ? [{ name: post.authorName }] : undefined,
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type: "article",
      publishedTime: post.publishedAt?.toISOString(),
      authors: post.authorName ? [post.authorName] : undefined,
      ...(post.coverImageUrl && {
        images: [
          {
            url: post.coverImageUrl,
            width: 1200,
            height: 630,
            alt: post.title,
          },
        ],
      }),
    },
    twitter: {
      card: post.coverImageUrl ? "summary_large_image" : "summary",
      title,
      description,
      ...(post.coverImageUrl && { images: [post.coverImageUrl] }),
    },
    alternates: {
      canonical: url,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post] = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), eq(blogPosts.status, "published")))
    .limit(1);

  if (!post) notFound();

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 md:py-14">
      <Link
        href="/blog"
        className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-700 mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to blog
      </Link>

      {post.coverImageUrl && (
        <div className="rounded-xl overflow-hidden mb-8">
          <img
            src={post.coverImageUrl}
            alt={post.title}
            className="w-full h-auto max-h-[400px] object-cover"
          />
        </div>
      )}

      <header className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground leading-tight">
          {post.title}
        </h1>
        <div className="mt-4 flex items-center gap-3 text-sm text-muted">
          {post.authorName && <span>By {post.authorName}</span>}
          {post.publishedAt && (
            <>
              <span>&middot;</span>
              <time dateTime={post.publishedAt.toISOString()}>
                {new Date(post.publishedAt).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </time>
            </>
          )}
        </div>
      </header>

      <div
        className="blog-content prose prose-stone max-w-none prose-headings:font-semibold prose-a:text-accent prose-img:rounded-lg"
        dangerouslySetInnerHTML={{ __html: post.content }}
      />
    </article>
  );
}
