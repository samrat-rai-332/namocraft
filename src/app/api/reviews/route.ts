import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, productReviews, products } from "@/db/schema";
import { auth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await auth();
  const email = session?.user?.email?.toLowerCase();

  if (!email) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const productId = Number(body?.productId);
  const rating = Number(body?.rating);
  const title = String(body?.title || "").trim().slice(0, 160);
  const reviewBody = String(body?.body || "").trim().slice(0, 3000);

  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "Invalid product" }, { status: 400 });
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Rating must be between 1 and 5" }, { status: 400 });
  }

  if (!reviewBody) {
    return NextResponse.json({ error: "Review body is required" }, { status: 400 });
  }

  const [product] = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  if (!product || !product.isActive) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const [existingReview] = await db
    .select()
    .from(productReviews)
    .where(and(eq(productReviews.productId, productId), eq(productReviews.customerEmail, email)))
    .limit(1);

  if (existingReview) {
    return NextResponse.json({ error: "You already submitted a review for this product" }, { status: 409 });
  }

  const [verifiedPurchase] = await db
    .select({ orderId: orderItems.orderId })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(and(eq(orderItems.productId, productId), eq(orders.customerEmail, email)))
    .limit(1);

  await db.insert(productReviews).values({
    productId,
    customerEmail: email,
    rating,
    title: title || null,
    body: reviewBody,
    verifiedPurchase: Boolean(verifiedPurchase),
    status: "pending",
  });

  return NextResponse.json({ success: true, pendingModeration: true });
}
