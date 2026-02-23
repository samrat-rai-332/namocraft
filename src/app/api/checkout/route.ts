import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { buildStripeLineItems, CheckoutCartItem, computeCheckoutTotals } from "@/lib/checkout";
import { SITE_URL } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { db } from "@/db";
import { abandonedCarts, coupons, products, referralCodes, shippingRules } from "@/db/schema";
import {
  computeCouponDiscountCents,
  normalizeCouponCode,
  validateCouponEligibility,
} from "@/lib/coupons";
import { eq, inArray } from "drizzle-orm";
import { trackMarketingEvent } from "@/lib/marketing";
import { trackServerInitiateCheckout } from "@/lib/meta-capi";
import { auth } from "@/lib/auth";
import { computeShippingCentsFromRules } from "@/lib/shipping";
import { computeProjectedMarginPct } from "@/lib/margins";

export async function POST(req: NextRequest) {
  try {
    const userSession = await auth();
    const {
      items,
      couponCode,
      referralCode,
    }: { items: CheckoutCartItem[]; couponCode?: string; referralCode?: string } = await req.json();

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }

    const subtotalCents = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const activeShippingRules = await db
      .select()
      .from(shippingRules)
      .where(eq(shippingRules.isActive, true));
    const optimizedShippingCents = computeShippingCentsFromRules(activeShippingRules, {
      subtotalCents,
      itemCount,
    });

    const totals = computeCheckoutTotals(items, optimizedShippingCents);
    const lineItems = buildStripeLineItems(items, optimizedShippingCents);

    const productIds = [...new Set(items.map((item) => item.id))];
    const productRows = productIds.length
      ? await db
          .select({ id: products.id, costCents: products.costCents })
          .from(products)
          .where(inArray(products.id, productIds))
      : [];
    const costByProductId = new Map(productRows.map((row) => [row.id, row.costCents ?? 0]));

    let appliedCouponCode = "";
    let appliedReferralCode = "";
    let discountCents = 0;
    let stripeCouponId: string | undefined;

    if (typeof couponCode === "string" && couponCode.trim()) {
      const normalizedCode = normalizeCouponCode(couponCode);
      const [coupon] = await db
        .select()
        .from(coupons)
        .where(eq(coupons.code, normalizedCode))
        .limit(1);

      if (!coupon) {
        return NextResponse.json({ error: "Invalid coupon code" }, { status: 400 });
      }

      const discountPreviewCents = computeCouponDiscountCents(coupon, totals.subtotalCents);
      const projectedMarginPct = computeProjectedMarginPct(items, costByProductId, discountPreviewCents);
      const validation = validateCouponEligibility(coupon, totals.subtotalCents, {
        projectedMarginPct,
      });
      if (!validation.valid) {
        return NextResponse.json({ error: validation.reason }, { status: 400 });
      }

      appliedCouponCode = normalizedCode;
      discountCents = discountPreviewCents;

      if (discountCents > 0) {
        if (coupon.discountType === "percentage") {
          stripeCouponId = (
            await stripe.coupons.create({
              duration: "once",
              percent_off: coupon.discountValue,
              name: `Promo ${normalizedCode}`,
            })
          ).id;
        } else if (coupon.discountType === "fixed") {
          stripeCouponId = (
            await stripe.coupons.create({
              duration: "once",
              amount_off: discountCents,
              currency: "usd",
              name: `Promo ${normalizedCode}`,
            })
          ).id;
        }
      }
    }

    if (typeof referralCode === "string" && referralCode.trim()) {
      const normalizedReferralCode = referralCode.trim().toUpperCase();
      const [refCode] = await db
        .select()
        .from(referralCodes)
        .where(eq(referralCodes.code, normalizedReferralCode))
        .limit(1);

      if (!refCode || !refCode.isActive) {
        return NextResponse.json({ error: "Invalid referral code" }, { status: 400 });
      }

      if (
        userSession?.user?.email &&
        refCode.ownerEmail.toLowerCase() === userSession.user.email.toLowerCase()
      ) {
        return NextResponse.json({ error: "You cannot use your own referral code" }, { status: 400 });
      }

      appliedReferralCode = normalizedReferralCode;
    }

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: lineItems,
      discounts: stripeCouponId ? [{ coupon: stripeCouponId }] : undefined,
      success_url: `${SITE_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SITE_URL}/cart`,
      metadata: {
        items: JSON.stringify(
          items.map((i) => ({ id: i.id, name: i.name, qty: i.quantity, price: i.priceCents }))
        ),
        shippingCents: String(totals.shippingCents),
        discountCents: String(discountCents),
        couponCode: appliedCouponCode,
        referralCode: appliedReferralCode,
      },
    });

    await trackMarketingEvent({
      event: "checkout_started",
      email: userSession?.user?.email || null,
      source: "cart",
      payload: {
        itemCount: items.length,
        couponCode: appliedCouponCode || null,
        referralCode: appliedReferralCode || null,
        subtotalCents: totals.subtotalCents,
        shippingCents: totals.shippingCents,
        discountCents,
      },
    });

    // Facebook Conversions API – InitiateCheckout event
    await trackServerInitiateCheckout({
      email: userSession?.user?.email || null,
      totalCents: totals.subtotalCents,
      numItems: items.reduce((sum, i) => sum + i.quantity, 0),
      contentIds: items.map((i) => i.id),
      req,
    });

    if (userSession?.user?.email) {
      await db
        .update(abandonedCarts)
        .set({ recoveredAt: new Date(), updatedAt: new Date() })
        .where(eq(abandonedCarts.email, userSession.user.email.toLowerCase()));
    }

    return NextResponse.json({ url: checkoutSession.url });
  } catch (err) {
    logger.error("checkout.create_session_failed", err);
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
