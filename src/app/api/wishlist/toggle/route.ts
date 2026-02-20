import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { wishlistItems } from "@/db/schema";
import { auth } from "@/lib/auth";
import { trackServerAddToWishlist } from "@/lib/meta-capi";

export async function POST(req: NextRequest) {
  const session = await auth();
  const email = session?.user?.email?.toLowerCase();

  if (!email) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const productId = Number(body?.productId);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "Invalid product" }, { status: 400 });
  }

  const [existing] = await db
    .select()
    .from(wishlistItems)
    .where(and(eq(wishlistItems.customerEmail, email), eq(wishlistItems.productId, productId)))
    .limit(1);

  if (existing) {
    await db.delete(wishlistItems).where(eq(wishlistItems.id, existing.id));
    return NextResponse.json({ active: false });
  }

  await db.insert(wishlistItems).values({
    customerEmail: email,
    productId,
  });

  // Facebook Conversions API – AddToWishlist event
  await trackServerAddToWishlist({
    email,
    productId,
    req,
  });

  return NextResponse.json({ active: true });
}
