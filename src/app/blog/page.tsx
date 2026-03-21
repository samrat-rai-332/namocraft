import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { blogPosts } from "@/db/schema";
import { SITE_NAME, SITE_URL } from "@/lib/constants";
import { ArrowRight } from "lucide-react";

export const metadata = {
  title: "Blog",
  description: `Stories, guides, and insights about Nepali culture and craftsmanship from ${SITE_NAME}.`,
  openGraph: {
    title: `Blog | ${SITE_NAME}`,
    description: `Stories, guides, and insights about Nepali culture and craftsmanship from ${SITE_NAME}.`,
    url: `${SITE_URL}/blog`,
    siteName: SITE_NAME,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: `Blog | ${SITE_NAME}`,
    description: `Stories, guides, and insights about Nepali culture and craftsmanship from ${SITE_NAME}.`,
  },
  alternates: {
    canonical: `${SITE_URL}/blog`,
  },
};

export default async function BlogPage() {
  const posts = await db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.status, "published"))
    .orderBy(desc(blogPosts.publishedAt));

  const [featured, ...rest] = posts;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16">
      {/* Header */}
      <div className="mb-12 text-center">
        <p className="text-sm font-medium uppercase tracking-widest text-amber-700 mb-3">
          Our Stories
        </p>
        <h1 className="text-4xl md:text-5xl font-bold text-stone-900">
          Blog
        </h1>
        <p className="mt-4 text-lg text-stone-500 max-w-xl mx-auto">
          Stories, guides, and insights about Nepali culture, craftsmanship, and
          our journey.
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="text-center py-24">
          <div className="text-5xl mb-4">📝</div>
          <p className="text-stone-500 text-lg">No posts yet. Check back soon!</p>
        </div>
      ) : (
        <>
          {/* Featured post (first post) */}
          {featured && (
            <Link
              href={`/blog/${featured.slug}`}
              className="group block mb-14"
            >
              <div className="grid md:grid-cols-2 gap-6 md:gap-10 items-center">
                <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-stone-100">
                  {featured.coverImageUrl ? (
                    <img
                      src={featured.coverImageUrl}
                      alt={featured.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-amber-50 to-stone-100 flex items-center justify-center">
                      <span className="text-6xl">📝</span>
                    </div>
                  )}
                </div>
                <div>
                  <div className="inline-flex items-center rounded-full bg-amber-50 text-amber-800 text-xs font-semibold px-3 py-1 mb-4">
                    Latest
                  </div>
                  <h2 className="text-2xl md:text-3xl font-bold text-stone-900 group-hover:text-amber-800 transition-colors leading-snug">
                    {featured.title}
                  </h2>
                  {featured.excerpt && (
                    <p className="mt-3 text-stone-500 leading-relaxed line-clamp-3">
                      {featured.excerpt}
                    </p>
                  )}
                  <div className="mt-4 flex items-center gap-3 text-sm text-stone-400">
                    {featured.authorName && (
                      <span className="font-medium text-stone-600">
                        {featured.authorName}
                      </span>
                    )}
                    {featured.publishedAt && (
                      <>
                        <span>&middot;</span>
                        <time>
                          {new Date(featured.publishedAt).toLocaleDateString(
                            "en-US",
                            { month: "long", day: "numeric", year: "numeric" }
                          )}
                        </time>
                      </>
                    )}
                  </div>
                  <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 group-hover:gap-2.5 transition-all">
                    Read article
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </Link>
          )}

          {/* Divider */}
          {rest.length > 0 && (
            <div className="border-t border-stone-200 mb-10" />
          )}

          {/* Remaining posts grid */}
          {rest.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {rest.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group flex flex-col"
                >
                  <div className="aspect-[16/10] rounded-xl overflow-hidden bg-stone-100 mb-4">
                    {post.coverImageUrl ? (
                      <img
                        src={post.coverImageUrl}
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-amber-50 to-stone-100 flex items-center justify-center">
                        <span className="text-4xl">📝</span>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 flex flex-col">
                    <p className="text-xs text-stone-400 mb-2">
                      {post.publishedAt
                        ? new Date(post.publishedAt).toLocaleDateString(
                            "en-US",
                            { month: "long", day: "numeric", year: "numeric" }
                          )
                        : ""}
                      {post.authorName && ` · ${post.authorName}`}
                    </p>
                    <h2 className="text-lg font-bold text-stone-900 group-hover:text-amber-800 transition-colors line-clamp-2 leading-snug">
                      {post.title}
                    </h2>
                    {post.excerpt && (
                      <p className="mt-2 text-sm text-stone-500 line-clamp-2 flex-1">
                        {post.excerpt}
                      </p>
                    )}
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-amber-700 group-hover:gap-2 transition-all">
                      Read more
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
