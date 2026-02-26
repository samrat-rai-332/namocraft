import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { orderItems, orders, returnRequests, shipments } from "@/db/schema";
import { requireUser } from "@/lib/auth-access";
import { sendReturnRequestReceivedEmail } from "@/lib/notifications";
import { formatPrice } from "@/lib/utils";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AccountOrderDetailPage({ params }: PageProps) {
  const session = await requireUser();
  const email = session.user.email?.toLowerCase();
  if (!email) notFound();

  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    notFound();
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.customerEmail, email)))
    .limit(1);

  if (!order) {
    notFound();
  }

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  const shipmentRows = await db.select().from(shipments).where(eq(shipments.orderId, order.id));
  const existingReturns = await db
    .select()
    .from(returnRequests)
    .where(and(eq(returnRequests.orderId, order.id), eq(returnRequests.customerEmail, email)));

  const now = new Date();
  const withinReturnWindow =
    now.getTime() - order.createdAt.getTime() <= 14 * 24 * 60 * 60 * 1000;

  async function requestReturnAction(formData: FormData) {
    "use server";

    const authSession = await requireUser();
    const authEmail = authSession.user.email?.toLowerCase();
    if (!authEmail) return;

    const reason = String(formData.get("reason") || "").trim().slice(0, 1000);
    if (!reason) return;

    const [sameOrder] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.id, order.id), eq(orders.customerEmail, authEmail)))
      .limit(1);

    if (!sameOrder) return;

    const [createdRequest] = await db.insert(returnRequests).values({
      orderId: order.id,
      customerEmail: authEmail,
      reason,
      status: "requested",
    }).returning({ id: returnRequests.id });

    if (createdRequest?.id) {
      await sendReturnRequestReceivedEmail({
        email: authEmail,
        requestId: createdRequest.id,
        orderId: order.id,
        reason,
      });
    }

    revalidatePath(`/account/orders/${order.id}`);
    revalidatePath("/account/returns");
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 md:py-14">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-foreground">Order #{order.id}</h1>
          <p className="mt-1 text-sm text-muted">Placed on {order.createdAt.toLocaleString()}</p>
        </div>
        <Link href="/account" className="text-sm text-accent hover:text-accent-hover">
          Back to My Account
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-foreground mb-4">Items</h2>
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-stone-100 px-3 py-2"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{item.productName}</p>
                  <p className="text-xs text-muted">Qty: {item.quantity}</p>
                </div>
                <p className="text-sm text-foreground">
                  {formatPrice(item.unitPriceCents * item.quantity)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5 h-fit">
          <h2 className="text-lg font-semibold text-foreground mb-4">Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-muted">
              <span>Status</span>
              <span className="capitalize">{order.status}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotalCents)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Shipping</span>
              <span>{formatPrice(order.shippingCents || 0)}</span>
            </div>
            {(order.discountCents || 0) > 0 && (
              <div className="flex justify-between text-green-700">
                <span>Discount</span>
                <span>-{formatPrice(order.discountCents || 0)}</span>
              </div>
            )}
            <div className="border-t border-stone-200 pt-2 flex justify-between font-semibold text-foreground">
              <span>Total</span>
              <span>{formatPrice(order.totalCents)}</span>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-stone-200">
            <h3 className="text-sm font-semibold text-foreground mb-2">Shipment Tracking</h3>
            {shipmentRows.length === 0 ? (
              <p className="text-xs text-muted">No shipment updates yet.</p>
            ) : (
              <div className="space-y-2 mb-4">
                {shipmentRows.map((shipment) => (
                  <div key={shipment.id} className="rounded-md border border-stone-200 p-2 text-xs">
                    <p className="font-medium capitalize text-foreground">{shipment.status.replaceAll("_", " ")}</p>
                    <p className="mt-1 text-muted">
                      {shipment.carrier || "Carrier pending"}
                      {shipment.trackingNumber ? ` • ${shipment.trackingNumber}` : ""}
                    </p>
                    {shipment.trackingUrl && (
                      <a
                        href={shipment.trackingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-block text-accent hover:text-accent-hover"
                      >
                        Track package
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-2 pt-5 border-t border-stone-200">
            <h3 className="text-sm font-semibold text-foreground mb-2">Returns</h3>
            {!withinReturnWindow ? (
              <p className="text-xs text-muted">Return window has closed for this order.</p>
            ) : (
              <form action={requestReturnAction} className="space-y-2">
                <textarea
                  name="reason"
                  rows={3}
                  placeholder="Tell us the reason for your return request"
                  className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                  required
                />
                <button
                  type="submit"
                  className="rounded-md bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-800"
                >
                  Request Return
                </button>
              </form>
            )}

            {existingReturns.length > 0 && (
              <div className="mt-4 space-y-2">
                {existingReturns.map((request) => (
                  <div key={request.id} className="rounded-md border border-stone-200 p-2 text-xs">
                    <p className="font-medium text-foreground">
                      Request #{request.id} - <span className="capitalize">{request.status}</span>
                    </p>
                    <p className="mt-1 text-muted">{request.reason}</p>
                  </div>
                ))}
                <Link href="/account/returns" className="inline-block text-xs text-accent hover:text-accent-hover">
                  View all return requests
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
