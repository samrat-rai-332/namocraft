import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { stripe } from "@/lib/stripe";
import { db } from "@/db";
import {
  coupons,
  loyaltyAccounts,
  loyaltyTransactions,
  orderItems,
  orders,
  referralCodes,
  referralRewards,
} from "@/db/schema";
import { logger } from "@/lib/logger";
import { normalizeCouponCode } from "@/lib/coupons";
import { trackMarketingEvent } from "@/lib/marketing";
import { computeLoyaltyTier, pointsFromOrderTotal } from "@/lib/loyalty";
import { sendOrderConfirmationEmail } from "@/lib/notifications";
import { trackServerPurchase } from "@/lib/meta-capi";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    logger.error("stripe.webhook_signature_verification_failed", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;

    try {
      const items = session.metadata?.items
        ? JSON.parse(session.metadata.items)
        : [];

      const subtotal = items.reduce(
        (sum: number, i: { price: number; qty: number }) => sum + i.price * i.qty,
        0
      );

      const shippingCents = Number(session.metadata?.shippingCents || 0);
      const discountCents = Number(session.metadata?.discountCents || 0);
      const rawCouponCode = session.metadata?.couponCode || "";
      const couponCode = rawCouponCode ? normalizeCouponCode(rawCouponCode) : "";
      const rawReferralCode = session.metadata?.referralCode || "";
      const referralCode = rawReferralCode ? rawReferralCode.trim().toUpperCase() : "";
      const customerEmail = (session.customer_details?.email || "unknown@example.com").toLowerCase();

      const [order] = await db
        .insert(orders)
        .values({
          customerEmail,
          customerName: session.customer_details?.name || null,
          status: "paid",
          subtotalCents: subtotal,
          shippingCents,
          discountCents,
          totalCents: session.amount_total || 0,
          referralCode: referralCode || null,
          stripeSessionId: session.id,
          stripePaymentIntentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : null,
        })
        .returning({ id: orders.id });

      if (order && items.length > 0) {
        await db.insert(orderItems).values(
          items.map((i: { id: number; name: string; qty: number; price: number }) => ({
            orderId: order.id,
            productId: i.id,
            productName: i.name,
            quantity: i.qty,
            unitPriceCents: i.price,
          }))
        );
      }

      if (order && customerEmail !== "unknown@example.com") {
        await sendOrderConfirmationEmail({
          email: customerEmail,
          orderId: order.id,
          customerName: session.customer_details?.name || null,
          subtotalCents: subtotal,
          shippingCents,
          discountCents,
          totalCents: session.amount_total || 0,
          items: items.map((i: { name: string; qty: number; price: number }) => ({
            name: i.name,
            quantity: i.qty,
            unitPriceCents: i.price,
          })),
        });
      }

      if (couponCode) {
        await db
          .update(coupons)
          .set({ usedCount: sql`${coupons.usedCount} + 1` })
          .where(eq(coupons.code, couponCode));
      }

      const awardedPurchasePoints = pointsFromOrderTotal((session.amount_total || 0) - discountCents);
      if (customerEmail && awardedPurchasePoints > 0) {
        const [existingAccount] = await db
          .select()
          .from(loyaltyAccounts)
          .where(eq(loyaltyAccounts.email, customerEmail))
          .limit(1);

        let accountId = existingAccount?.id;
        let nextBalance = awardedPurchasePoints;
        let nextLifetimeEarned = awardedPurchasePoints;

        if (!existingAccount) {
          const [newAccount] = await db
            .insert(loyaltyAccounts)
            .values({
              email: customerEmail,
              pointsBalance: awardedPurchasePoints,
              lifetimeEarnedPoints: awardedPurchasePoints,
              tier: computeLoyaltyTier(awardedPurchasePoints),
            })
            .returning({ id: loyaltyAccounts.id });
          accountId = newAccount.id;
        } else {
          nextBalance = existingAccount.pointsBalance + awardedPurchasePoints;
          nextLifetimeEarned = existingAccount.lifetimeEarnedPoints + awardedPurchasePoints;
          await db
            .update(loyaltyAccounts)
            .set({
              pointsBalance: nextBalance,
              lifetimeEarnedPoints: nextLifetimeEarned,
              tier: computeLoyaltyTier(nextBalance),
              updatedAt: new Date(),
            })
            .where(eq(loyaltyAccounts.id, existingAccount.id));
        }

        if (accountId) {
          await db.insert(loyaltyTransactions).values({
            accountId,
            email: customerEmail,
            pointsDelta: awardedPurchasePoints,
            type: "earn_purchase",
            orderId: order?.id || null,
            note: "Points earned from completed purchase",
          });
        }
      }

      if (referralCode && customerEmail) {
        const [ref] = await db
          .select()
          .from(referralCodes)
          .where(eq(referralCodes.code, referralCode))
          .limit(1);

        if (ref && ref.ownerEmail.toLowerCase() !== customerEmail) {
          const [existingReward] = order?.id
            ? await db
                .select()
                .from(referralRewards)
                .where(and(eq(referralRewards.orderId, order.id), eq(referralRewards.referralCode, referralCode)))
                .limit(1)
            : [];

          if (!existingReward && order?.id) {
            const rewardPoints = 50;

            await db.insert(referralRewards).values({
              referrerEmail: ref.ownerEmail.toLowerCase(),
              refereeEmail: customerEmail,
              referralCode,
              orderId: order.id,
              rewardPoints,
              status: "awarded",
            });

            const [referrerAccount] = await db
              .select()
              .from(loyaltyAccounts)
              .where(eq(loyaltyAccounts.email, ref.ownerEmail.toLowerCase()))
              .limit(1);

            let referrerAccountId = referrerAccount?.id;
            let referrerNextBalance = rewardPoints;

            if (!referrerAccount) {
              const [createdReferrer] = await db
                .insert(loyaltyAccounts)
                .values({
                  email: ref.ownerEmail.toLowerCase(),
                  pointsBalance: rewardPoints,
                  lifetimeEarnedPoints: rewardPoints,
                  tier: computeLoyaltyTier(rewardPoints),
                })
                .returning({ id: loyaltyAccounts.id });
              referrerAccountId = createdReferrer.id;
            } else {
              referrerNextBalance = referrerAccount.pointsBalance + rewardPoints;
              await db
                .update(loyaltyAccounts)
                .set({
                  pointsBalance: referrerNextBalance,
                  lifetimeEarnedPoints: referrerAccount.lifetimeEarnedPoints + rewardPoints,
                  tier: computeLoyaltyTier(referrerNextBalance),
                  updatedAt: new Date(),
                })
                .where(eq(loyaltyAccounts.id, referrerAccount.id));
            }

            if (referrerAccountId) {
              await db.insert(loyaltyTransactions).values({
                accountId: referrerAccountId,
                email: ref.ownerEmail.toLowerCase(),
                pointsDelta: rewardPoints,
                type: "referral_bonus",
                orderId: order.id,
                note: `Referral reward for order #${order.id}`,
              });
            }
          }
        }
      }

      await trackMarketingEvent({
        event: "purchase_completed",
        email: customerEmail,
        source: "stripe_webhook",
        payload: {
          orderId: order?.id,
          sessionId: session.id,
          totalCents: session.amount_total || 0,
          discountCents,
          couponCode: couponCode || null,
          referralCode: referralCode || null,
        },
      });

      // Facebook Conversions API – Purchase event
      await trackServerPurchase({
        email: customerEmail,
        orderId: String(order?.id ?? session.id),
        totalCents: session.amount_total || 0,
        items: items.map((i: { id: number; name: string; qty: number; price: number }) => ({
          id: i.id,
          name: i.name,
          quantity: i.qty,
          priceCents: i.price,
        })),
        req,
      });
    } catch (err) {
      logger.error("stripe.webhook_order_persist_failed", err, { eventType: event.type });
    }
  }

  return NextResponse.json({ received: true });
}
