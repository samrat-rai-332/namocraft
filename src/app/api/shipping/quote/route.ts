import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { shippingRules } from "@/db/schema";
import { computeShippingCentsFromRules } from "@/lib/shipping";
import type { CheckoutCartItem } from "@/lib/checkout";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const items: CheckoutCartItem[] = Array.isArray(body?.items) ? body.items : [];

  const subtotalCents = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const activeRules = await db
    .select()
    .from(shippingRules)
    .where(eq(shippingRules.isActive, true));

  const shippingCents = computeShippingCentsFromRules(activeRules, {
    subtotalCents,
    itemCount,
  });

  return NextResponse.json({ shippingCents });
}
