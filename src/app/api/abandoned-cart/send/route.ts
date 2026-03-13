import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { abandonedCarts } from "@/db/schema";
import { logger } from "@/lib/logger";
import { trackMarketingEvent } from "@/lib/marketing";
import { sendAbandonedCartReminderEmail } from "@/lib/notifications";

const REMINDER_DELAY_MINUTES = Number(process.env.ABANDONED_CART_REMINDER_DELAY_MINUTES || "60");

type CartLineItem = {
  id: number;
  name: string;
  slug: string;
  priceCents: number;
  imageUrl: string;
  quantity: number;
};

async function sendRecoveryEmail(
  email: string,
  payload: {
    subtotalCents: number;
    couponCode?: string | null;
    cartItems: CartLineItem[];
    reminderCount: number;
  }
) {
  return sendAbandonedCartReminderEmail({
    email,
    subtotalCents: payload.subtotalCents,
    couponCode: payload.couponCode,
    reminderCount: payload.reminderCount,
    cartItems: payload.cartItems,
  });
}

export async function POST(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const cutoff = new Date(Date.now() - REMINDER_DELAY_MINUTES * 60 * 1000);

    const carts = await db
      .select()
      .from(abandonedCarts)
      .where(
        and(
          isNull(abandonedCarts.recoveredAt),
          lt(abandonedCarts.lastCapturedAt, cutoff),
          sql`${abandonedCarts.reminderCount} < 2`
        )
      )
      .limit(100);

    let sent = 0;

    for (const cart of carts) {
      let cartItems: CartLineItem[] = [];
      try {
        const parsed = JSON.parse(cart.cartItems);
        cartItems = Array.isArray(parsed)
          ? parsed
              .map((item) => ({
                id: Number(item?.id || 0),
                name: String(item?.name || ""),
                slug: String(item?.slug || ""),
                priceCents: Number(item?.priceCents || 0),
                imageUrl: String(item?.imageUrl || ""),
                quantity: Number(item?.quantity || 0),
              }))
              .filter((item) => item.id > 0 && item.quantity > 0)
          : [];
      } catch {
        cartItems = [];
      }

      const result = await sendRecoveryEmail(cart.email, {
        subtotalCents: cart.subtotalCents,
        couponCode: cart.couponCode,
        cartItems,
        reminderCount: cart.reminderCount + 1,
      });

      if (!result.delivered) {
        continue;
      }

      await db
        .update(abandonedCarts)
        .set({
          reminderCount: cart.reminderCount + 1,
          lastReminderAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(abandonedCarts.id, cart.id));

      await trackMarketingEvent({
        event: "abandoned_cart_recovery_sent",
        email: cart.email,
        source: "automation",
        payload: {
          itemCount: cartItems.length,
          subtotalCents: cart.subtotalCents,
          reminderCount: cart.reminderCount + 1,
          couponCode: cart.couponCode || null,
        },
      });

      sent += 1;
    }

    return NextResponse.json({ success: true, processed: carts.length, sent });
  } catch (err) {
    logger.error("abandoned_cart.send_failed", err);
    return NextResponse.json({ error: "Failed to send abandoned cart reminders" }, { status: 500 });
  }
}
