import { NextRequest, NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { coupons, products } from "@/db/schema";
import {
  computeCouponDiscountCents,
  normalizeCouponCode,
  validateCouponEligibility,
} from "@/lib/coupons";
import { computeProjectedMarginPct } from "@/lib/margins";
import type { CheckoutCartItem } from "@/lib/checkout";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);

  const rawCode = typeof body?.code === "string" ? body.code : "";
  const subtotalCents = Number(body?.subtotalCents || 0);
  const items: CheckoutCartItem[] = Array.isArray(body?.items) ? body.items : [];

  if (!rawCode.trim()) {
    return NextResponse.json({ error: "Coupon code is required" }, { status: 400 });
  }

  if (!Number.isFinite(subtotalCents) || subtotalCents < 0) {
    return NextResponse.json({ error: "Invalid subtotal" }, { status: 400 });
  }

  const code = normalizeCouponCode(rawCode);
  const [coupon] = await db.select().from(coupons).where(eq(coupons.code, code)).limit(1);

  if (!coupon) {
    return NextResponse.json({ error: "Invalid coupon code" }, { status: 404 });
  }

  const discountCents = computeCouponDiscountCents(coupon, subtotalCents);

  const productIds = [...new Set(items.map((item) => item.id).filter((id) => Number.isInteger(id)))];
  const productRows = productIds.length
    ? await db
        .select({ id: products.id, costCents: products.costCents })
        .from(products)
        .where(inArray(products.id, productIds))
    : [];
  const costByProductId = new Map(productRows.map((row) => [row.id, row.costCents ?? 0]));
  const projectedMarginPct = items.length
    ? computeProjectedMarginPct(items, costByProductId, discountCents)
    : undefined;

  const validation = validateCouponEligibility(coupon, subtotalCents, { projectedMarginPct });
  if (!validation.valid) {
    return NextResponse.json({ error: validation.reason }, { status: 400 });
  }

  return NextResponse.json({
    valid: true,
    code,
    discountCents,
    discountType: coupon.discountType,
  });
}
