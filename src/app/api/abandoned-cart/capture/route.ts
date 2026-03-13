import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { abandonedCarts } from "@/db/schema";
import { logger } from "@/lib/logger";
import { trackMarketingEvent } from "@/lib/marketing";

type IncomingItem = {
  id: number;
  name: string;
  slug: string;
  priceCents: number;
  imageUrl: string;
  quantity: number;
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const session = await auth();

    const emailFromBody = typeof body?.email === "string" ? body.email : "";
    const email = (emailFromBody || session?.user?.email || "").trim().toLowerCase();

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    }

    const items: IncomingItem[] = Array.isArray(body?.items) ? body.items : [];
    const subtotalCents = Number(body?.subtotalCents || 0);
    const couponCode = typeof body?.couponCode === "string" ? body.couponCode.trim().toUpperCase() : "";

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }

    if (!Number.isFinite(subtotalCents) || subtotalCents < 0) {
      return NextResponse.json({ error: "Invalid subtotal" }, { status: 400 });
    }

    const [existing] = await db
      .select({
        id: abandonedCarts.id,
        recoveredAt: abandonedCarts.recoveredAt,
      })
      .from(abandonedCarts)
      .where(eq(abandonedCarts.email, email))
      .limit(1);

    const now = new Date();

    if (!existing) {
      await db.insert(abandonedCarts).values({
        email,
        cartItems: JSON.stringify(items),
        subtotalCents,
        couponCode: couponCode || null,
        lastCapturedAt: now,
        updatedAt: now,
      });
    } else {
      await db
        .update(abandonedCarts)
        .set({
          cartItems: JSON.stringify(items),
          subtotalCents,
          couponCode: couponCode || null,
          lastCapturedAt: now,
          updatedAt: now,
          recoveredAt: null,
        })
        .where(eq(abandonedCarts.id, existing.id));
    }

    await trackMarketingEvent({
      event: "abandoned_cart_captured",
      email,
      source: "cart",
      payload: {
        itemCount: items.length,
        subtotalCents,
        couponCode: couponCode || null,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    logger.error("abandoned_cart.capture_failed", err);
    return NextResponse.json({ error: "Failed to capture cart" }, { status: 500 });
  }
}
