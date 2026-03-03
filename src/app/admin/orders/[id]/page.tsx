import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, shipments } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-access";
import { formatPrice } from "@/lib/utils";

const STATUS_OPTIONS = ["pending", "paid", "processing", "shipped", "cancelled"];
const SHIPMENT_STATUS_OPTIONS = [
  "label_created",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "exception",
];

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminOrderDetailPage({ params }: PageProps) {
  await requireAdmin();

  const { id } = await params;
  const orderId = Number(id);

  if (!Number.isInteger(orderId) || orderId <= 0) {
    notFound();
  }

  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);

  if (!order) {
    notFound();
  }

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  const shipmentRows = await db.select().from(shipments).where(eq(shipments.orderId, orderId));

  async function updateOrderStatus(formData: FormData) {
    "use server";

    await requireAdmin();

    const nextStatus = String(formData.get("status") || "").trim().toLowerCase();
    if (!STATUS_OPTIONS.includes(nextStatus)) {
      return;
    }

    await db.update(orders).set({ status: nextStatus }).where(eq(orders.id, orderId));

    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${orderId}`);
  }

  async function upsertShipmentAction(formData: FormData) {
    "use server";

    await requireAdmin();

    const shipmentId = Number(formData.get("shipmentId") || 0);
    const carrier = String(formData.get("carrier") || "").trim().slice(0, 80);
    const trackingNumber = String(formData.get("trackingNumber") || "").trim().slice(0, 120);
    const trackingUrl = String(formData.get("trackingUrl") || "").trim().slice(0, 500);
    const status = String(formData.get("status") || "").trim().toLowerCase();

    if (!SHIPMENT_STATUS_OPTIONS.includes(status)) {
      return;
    }

    if (shipmentId > 0) {
      await db
        .update(shipments)
        .set({
          carrier: carrier || null,
          trackingNumber: trackingNumber || null,
          trackingUrl: trackingUrl || null,
          status,
          lastEventAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(shipments.id, shipmentId));
    } else {
      await db.insert(shipments).values({
        orderId,
        carrier: carrier || null,
        trackingNumber: trackingNumber || null,
        trackingUrl: trackingUrl || null,
        status,
        lastEventAt: new Date(),
      });
    }

    if (["in_transit", "out_for_delivery", "delivered"].includes(status)) {
      await db.update(orders).set({ status: "shipped" }).where(eq(orders.id, orderId));
    }

    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${orderId}`);
    revalidatePath(`/account/orders/${orderId}`);
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Order #{order.id}</h1>
          <p className="mt-1 text-sm text-stone-500">
            Placed {order.createdAt.toLocaleString()} by {order.customerEmail}
          </p>
        </div>
        <Link href="/admin/orders" className="text-sm font-medium text-amber-700 hover:text-amber-800">
          &larr; Back to Orders
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide mb-4">Items</h2>
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-lg border border-stone-100 px-4 py-3 hover:bg-stone-50/50 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-stone-900">{item.productName}</p>
                    <p className="text-xs text-stone-400">Qty: {item.quantity} x {formatPrice(item.unitPriceCents)}</p>
                  </div>
                  <p className="text-sm font-medium text-stone-900">{formatPrice(item.unitPriceCents * item.quantity)}</p>
                </div>
              ))}
              {items.length === 0 && <p className="text-sm text-stone-400">No line items.</p>}
            </div>
          </div>

          {/* Shipments */}
          <div className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide mb-4">Shipments</h2>
            <div className="space-y-3 mb-4">
              {shipmentRows.map((shipment) => (
                <form key={shipment.id} action={upsertShipmentAction} className="rounded-lg border border-stone-200 p-4 space-y-3 bg-stone-50/50">
                  <input type="hidden" name="shipmentId" value={shipment.id} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input name="carrier" defaultValue={shipment.carrier || ""} placeholder="Carrier" className="rounded-lg border border-stone-300 px-3 py-2 text-sm" />
                    <input name="trackingNumber" defaultValue={shipment.trackingNumber || ""} placeholder="Tracking number" className="rounded-lg border border-stone-300 px-3 py-2 text-sm" />
                  </div>
                  <input name="trackingUrl" defaultValue={shipment.trackingUrl || ""} placeholder="Tracking URL" className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
                  <div className="flex items-center gap-3">
                    <select name="status" defaultValue={shipment.status} className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm">
                      {SHIPMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                    </select>
                    <button type="submit" className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors">Update</button>
                  </div>
                </form>
              ))}
            </div>

            <form action={upsertShipmentAction} className="rounded-lg border-2 border-dashed border-stone-300 p-4 space-y-3">
              <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide">Add New Shipment</p>
              <input type="hidden" name="shipmentId" value="0" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input name="carrier" placeholder="Carrier" className="rounded-lg border border-stone-300 px-3 py-2 text-sm" />
                <input name="trackingNumber" placeholder="Tracking number" className="rounded-lg border border-stone-300 px-3 py-2 text-sm" />
              </div>
              <input name="trackingUrl" placeholder="Tracking URL" className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
              <div className="flex items-center gap-3">
                <select name="status" defaultValue="label_created" className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm">
                  {SHIPMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                </select>
                <button type="submit" className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 transition-colors">Add</button>
              </div>
            </form>
          </div>
        </div>

        {/* Right sidebar */}
        <div className="space-y-6">
          <div className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide mb-4">Summary</h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-stone-500"><span>Subtotal</span><span>{formatPrice(order.subtotalCents)}</span></div>
              <div className="flex justify-between text-stone-500"><span>Shipping</span><span>{formatPrice(order.shippingCents || 0)}</span></div>
              {(order.discountCents || 0) > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>-{formatPrice(order.discountCents || 0)}</span></div>}
              <div className="flex justify-between text-stone-500"><span>Tax</span><span>{formatPrice(order.taxCents || 0)}</span></div>
              <div className="border-t border-stone-200 pt-2.5 flex justify-between font-bold text-stone-900"><span>Total</span><span>{formatPrice(order.totalCents)}</span></div>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-5">
            <form action={updateOrderStatus} className="space-y-3">
              <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide">Status</h2>
              <select name="status" defaultValue={order.status} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm">
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <button type="submit" className="w-full rounded-lg bg-stone-900 text-white px-3 py-2.5 text-sm font-medium hover:bg-stone-800 transition-colors">
                Update Status
              </button>
            </form>
          </div>

          {order.shippingAddress && (
            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide mb-3">Shipping Address</h2>
              <p className="text-sm text-stone-600 whitespace-pre-wrap">{order.shippingAddress}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
