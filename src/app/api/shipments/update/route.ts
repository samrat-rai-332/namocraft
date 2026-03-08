import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders, shipments } from "@/db/schema";
import { sendDeliveryCompletedEmail, sendShipmentStatusEmail } from "@/lib/notifications";

function isAuthorized(req: NextRequest) {
  const configuredSecret = process.env.SHIPMENT_WEBHOOK_SECRET;
  if (!configuredSecret) return false;
  const provided = req.headers.get("x-shipment-secret") || "";
  return provided === configuredSecret;
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const orderId = Number(body?.orderId);
  const trackingNumber = String(body?.trackingNumber || "").trim();
  const status = String(body?.status || "").trim().toLowerCase();
  const carrier = String(body?.carrier || "").trim();
  const trackingUrl = String(body?.trackingUrl || "").trim();

  if (!Number.isInteger(orderId) || orderId <= 0 || !status) {
    return NextResponse.json({ error: "Invalid shipment payload" }, { status: 400 });
  }

  if (trackingNumber) {
    const [existingByTracking] = await db
      .select()
      .from(shipments)
      .where(and(eq(shipments.orderId, orderId), eq(shipments.trackingNumber, trackingNumber)))
      .limit(1);

    if (existingByTracking) {
      await db
        .update(shipments)
        .set({
          status,
          carrier: carrier || existingByTracking.carrier,
          trackingUrl: trackingUrl || existingByTracking.trackingUrl,
          lastEventAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(shipments.id, existingByTracking.id));

      const [order] = await db
        .select({ customerEmail: orders.customerEmail })
        .from(orders)
        .where(eq(orders.id, orderId))
        .limit(1);

      if (order?.customerEmail) {
        await sendShipmentStatusEmail({
          email: order.customerEmail,
          orderId,
          status,
          carrier: carrier || existingByTracking.carrier,
          trackingNumber: trackingNumber || existingByTracking.trackingNumber,
          trackingUrl: trackingUrl || existingByTracking.trackingUrl,
        });

        if (existingByTracking.status !== "delivered" && status === "delivered") {
          await sendDeliveryCompletedEmail({
            email: order.customerEmail,
            orderId,
          });
        }
      }

      return NextResponse.json({ success: true, shipmentId: existingByTracking.id });
    }
  }

  const [created] = await db
    .insert(shipments)
    .values({
      orderId,
      carrier: carrier || null,
      trackingNumber: trackingNumber || null,
      trackingUrl: trackingUrl || null,
      status,
      lastEventAt: new Date(),
      updatedAt: new Date(),
    })
    .returning({ id: shipments.id });

  const [order] = await db
    .select({ customerEmail: orders.customerEmail })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (order?.customerEmail) {
    await sendShipmentStatusEmail({
      email: order.customerEmail,
      orderId,
      status,
      carrier: carrier || null,
      trackingNumber: trackingNumber || null,
      trackingUrl: trackingUrl || null,
    });

    if (status === "delivered") {
      await sendDeliveryCompletedEmail({
        email: order.customerEmail,
        orderId,
      });
    }
  }

  return NextResponse.json({ success: true, shipmentId: created.id });
}
