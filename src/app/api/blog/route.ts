import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { db } from "@/db";
import { blogPosts } from "@/db/schema";

// GET all blog posts (public: published only, admin: all)
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    const isAdmin = session?.user?.email && isAdminEmail(session.user.email);
    const showAll = req.nextUrl.searchParams.get("all") === "true" && isAdmin;

    const posts = showAll
      ? await db.select().from(blogPosts).orderBy(desc(blogPosts.createdAt))
      : await db
          .select()
          .from(blogPosts)
          .where(eq(blogPosts.status, "published"))
          .orderBy(desc(blogPosts.publishedAt));

    return NextResponse.json({ posts });
  } catch {
    return NextResponse.json({ error: "Failed to fetch posts" }, { status: 500 });
  }
}

// POST create a new blog post (admin only)
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email || !isAdminEmail(session.user.email)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const title = String(body?.title || "").trim().slice(0, 255);
    const content = String(body?.content || "").trim();
    const excerpt = String(body?.excerpt || "").trim().slice(0, 500);
    const coverImageUrl = String(body?.coverImageUrl || "").trim();
    const metaTitle = String(body?.metaTitle || "").trim().slice(0, 255);
    const metaDescription = String(body?.metaDescription || "").trim().slice(0, 500);
    const status = body?.status === "published" ? "published" : "draft";

    if (!title || !content) {
      return NextResponse.json({ error: "Title and content are required" }, { status: 400 });
    }

    // Generate slug
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 200);

    const unique = `${slug}-${Date.now().toString(36)}`;

    const [post] = await db
      .insert(blogPosts)
      .values({
        title,
        slug: unique,
        excerpt: excerpt || null,
        content,
        coverImageUrl: coverImageUrl || null,
        metaTitle: metaTitle || null,
        metaDescription: metaDescription || null,
        authorEmail: session.user.email,
        authorName: session.user.name || session.user.email.split("@")[0],
        status,
        publishedAt: status === "published" ? new Date() : null,
      })
      .returning();

    return NextResponse.json({ post });
  } catch {
    return NextResponse.json({ error: "Failed to create post" }, { status: 500 });
  }
}
