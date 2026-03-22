import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { db } from "@/db";
import { categories } from "@/db/schema";

export async function GET() {
  try {
    const rows = await db
      .select()
      .from(categories)
      .orderBy(desc(categories.position), desc(categories.createdAt));
    return NextResponse.json({ categories: rows });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch categories" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email || !isAdminEmail(session.user.email)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const name = String(body?.name || "").trim().slice(0, 255);
    const description = String(body?.description || "").trim() || null;
    const imageUrl = String(body?.imageUrl || "").trim() || null;
    const position = Number(body?.position) || 0;

    if (!name) {
      return NextResponse.json(
        { error: "Category name is required" },
        { status: 400 }
      );
    }

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 200);

    const unique = `${slug}-${Date.now().toString(36)}`;

    const [cat] = await db
      .insert(categories)
      .values({ name, slug: unique, description, imageUrl, position })
      .returning();

    return NextResponse.json({ category: cat });
  } catch {
    return NextResponse.json(
      { error: "Failed to create category" },
      { status: 500 }
    );
  }
}
