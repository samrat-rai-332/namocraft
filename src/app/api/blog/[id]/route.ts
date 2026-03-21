import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { db } from "@/db";
import { blogPosts } from "@/db/schema";

// PUT update a blog post
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.email || !isAdminEmail(session.user.email)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const postId = parseInt(id, 10);
    if (isNaN(postId)) {
      return NextResponse.json({ error: "Invalid post ID" }, { status: 400 });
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

    const [existing] = await db
      .select()
      .from(blogPosts)
      .where(eq(blogPosts.id, postId))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const updatedData: Record<string, unknown> = {
      title,
      content,
      excerpt: excerpt || null,
      coverImageUrl: coverImageUrl || null,
      metaTitle: metaTitle || null,
      metaDescription: metaDescription || null,
      status,
      updatedAt: new Date(),
    };

    if (status === "published" && !existing.publishedAt) {
      updatedData.publishedAt = new Date();
    }

    const [updated] = await db
      .update(blogPosts)
      .set(updatedData)
      .where(eq(blogPosts.id, postId))
      .returning();

    return NextResponse.json({ post: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update post" }, { status: 500 });
  }
}

// DELETE a blog post
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.email || !isAdminEmail(session.user.email)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const postId = parseInt(id, 10);
    if (isNaN(postId)) {
      return NextResponse.json({ error: "Invalid post ID" }, { status: 400 });
    }

    await db.delete(blogPosts).where(eq(blogPosts.id, postId));
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete post" }, { status: 500 });
  }
}
