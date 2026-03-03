import Link from "next/link";
import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-access";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Admin Orders" };

function getDateDaysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

export default async function AdminOrdersPage() {
  await requireAdmin();

  const orderRows = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(200);

  const thirtyAgo = getDateDaysAgo(30);

  const [totalOrders] = await db.select({ v: count() }).from(orders);
  const [recentOrders] = await db.select({ v: count() }).from(orders).where(gte(orders.createdAt, thirtyAgo));
  const [recentRevenue] = await db.select({ v: sql<number>`coalesce(sum(${orders.totalCents}), 0)` }).from(orders).where(gte(orders.createdAt, thirtyAgo));
  const [pendingOrders] = await db.select({ v: count() }).from(orders).where(eq(orders.status, "pending"));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Orders</h1>
        <p className="text-sm text-stone-500 mt-1">Latest {orderRows.length} orders. Click any order to manage.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Total Orders</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{totalOrders?.v || 0}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Orders (30d)</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{recentOrders?.v || 0}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Revenue (30d)</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{formatPrice(Number(recentRevenue?.v || 0))}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Pending</p>
          <p className={`mt-1 text-2xl font-bold ${pendingOrders?.v ? "text-amber-600" : "text-green-600"}`}>{pendingOrders?.v || 0}</p>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[760px]">
            <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase tracking-wide text-stone-400">
              <tr>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {orderRows.map((order) => (
                <tr key={order.id} className="border-b border-stone-50 last:border-b-0 hover:bg-stone-50/50 transition-colors">
                  <td className="px-5 py-3 text-sm font-medium text-stone-900">#{order.id}</td>
                  <td className="px-5 py-3">
                    <p className="text-sm text-stone-900">{order.customerName || "-"}</p>
                    <p className="text-xs text-stone-400">{order.customerEmail}</p>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                      order.status === "paid" ? "bg-green-50 text-green-700"
                        : order.status === "shipped" ? "bg-blue-50 text-blue-700"
                        : order.status === "processing" ? "bg-amber-50 text-amber-700"
                        : order.status === "cancelled" ? "bg-red-50 text-red-700"
                        : "bg-stone-100 text-stone-600"
                    }`}>{order.status}</span>
                  </td>
                  <td className="px-5 py-3 text-sm font-medium text-stone-900">{formatPrice(order.totalCents)}</td>
                  <td className="px-5 py-3 text-sm text-stone-500">{order.createdAt.toLocaleDateString()}</td>
                  <td className="px-5 py-3">
                    <Link href={`/admin/orders/${order.id}`} className="text-sm font-medium text-amber-700 hover:text-amber-800">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
              {orderRows.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-stone-400">No orders found yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
