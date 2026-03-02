import { and, desc, eq, gte, lt, sql, count } from "drizzle-orm";
import { db } from "@/db";
import {
  orders,
  products,
  returnRequests,
  productReviews,
  marketingEvents,
  subscribers,
} from "@/db/schema";
import { requireAdmin } from "@/lib/admin-access";
import { formatPrice } from "@/lib/utils";
import { DashboardCharts } from "./DashboardCharts";

export const metadata = { title: "Admin Dashboard" };

function getDateDaysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function pctChange(current: number, previous: number) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

export default async function AdminDashboardPage() {
  const session = await requireAdmin();

  const thirtyAgo = getDateDaysAgo(30);
  const sixtyAgo = getDateDaysAgo(60);

  const [curRev] = await db
    .select({ v: sql<number>`coalesce(sum(${orders.totalCents}), 0)` })
    .from(orders)
    .where(gte(orders.createdAt, thirtyAgo));
  const [prevRev] = await db
    .select({ v: sql<number>`coalesce(sum(${orders.totalCents}), 0)` })
    .from(orders)
    .where(and(gte(orders.createdAt, sixtyAgo), lt(orders.createdAt, thirtyAgo)));
  const [curOrd] = await db.select({ v: sql<number>`count(*)` }).from(orders).where(gte(orders.createdAt, thirtyAgo));
  const [prevOrd] = await db.select({ v: sql<number>`count(*)` }).from(orders).where(and(gte(orders.createdAt, sixtyAgo), lt(orders.createdAt, thirtyAgo)));

  const [totalProducts] = await db.select({ v: count() }).from(products).where(eq(products.isActive, true));
  const [lowStock] = await db.select({ v: count() }).from(products).where(and(eq(products.isActive, true), lt(products.inventoryQty, 10)));
  const [pendingReturns] = await db.select({ v: count() }).from(returnRequests).where(eq(returnRequests.status, "requested"));
  const [pendingReviews] = await db.select({ v: count() }).from(productReviews).where(eq(productReviews.status, "pending"));
  const [totalSubs] = await db.select({ v: count() }).from(subscribers).where(eq(subscribers.isActive, true));

  const revenue = Number(curRev?.v || 0);
  const prevRevenue = Number(prevRev?.v || 0);
  const orderCount = Number(curOrd?.v || 0);
  const prevOrders = Number(prevOrd?.v || 0);
  const aov = orderCount > 0 ? Math.round(revenue / orderCount) : 0;
  const prevAov = prevOrders > 0 ? Math.round(prevRevenue / prevOrders) : 0;

  const dailyRevenueRows = await db
    .select({
      day: sql<string>`to_char(${orders.createdAt}, 'MM/DD')`,
      revenue: sql<number>`coalesce(sum(${orders.totalCents}), 0)`,
      orders: sql<number>`count(*)`,
    })
    .from(orders)
    .where(gte(orders.createdAt, thirtyAgo))
    .groupBy(sql`to_char(${orders.createdAt}, 'MM/DD')`, sql`date_trunc('day', ${orders.createdAt})`)
    .orderBy(sql`date_trunc('day', ${orders.createdAt})`);

  const dailyRevenue = dailyRevenueRows.map((r) => ({
    day: r.day,
    revenue: Number(r.revenue) / 100,
    orders: Number(r.orders),
  }));

  const statusBreakdown = await db
    .select({ status: orders.status, count: sql<number>`count(*)` })
    .from(orders)
    .groupBy(orders.status);

  const statusData = statusBreakdown.map((r) => ({ name: String(r.status), value: Number(r.count) }));

  const recentOrders = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(5);

  const sourceRows = await db
    .select({ source: marketingEvents.source, count: sql<number>`count(*)` })
    .from(marketingEvents)
    .where(gte(marketingEvents.createdAt, thirtyAgo))
    .groupBy(marketingEvents.source)
    .orderBy(desc(sql`count(*)`))
    .limit(8);

  const sourceData = sourceRows.map((r) => ({ name: (r.source || "unknown").toUpperCase(), value: Number(r.count) }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Dashboard</h1>
        <p className="text-sm text-stone-500 mt-1">Welcome back, {session.user.name || session.user.email}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: "Revenue (30d)", value: formatPrice(revenue), delta: pctChange(revenue, prevRevenue), sub: "vs previous 30d" },
          { label: "Orders (30d)", value: String(orderCount), delta: pctChange(orderCount, prevOrders), sub: "vs previous 30d" },
          { label: "Avg Order Value", value: formatPrice(aov), delta: pctChange(aov, prevAov), sub: "vs previous 30d" },
          { label: "Subscribers", value: String(totalSubs?.v || 0), delta: 0, sub: "active email subscribers" },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-stone-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">{kpi.label}</p>
            <p className="mt-2 text-2xl font-bold text-stone-900">{kpi.value}</p>
            <p className="mt-1 text-xs text-stone-500">
              <span className={kpi.delta > 0 ? "text-green-600" : kpi.delta < 0 ? "text-red-600" : "text-stone-400"}>
                {kpi.delta >= 0 ? "+" : ""}{kpi.delta.toFixed(1)}%
              </span>{" "}{kpi.sub}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Active Products", value: totalProducts?.v || 0, color: "text-amber-700" },
          { label: "Low Stock Items", value: lowStock?.v || 0, color: lowStock?.v ? "text-red-600" : "text-green-600" },
          { label: "Pending Returns", value: pendingReturns?.v || 0, color: pendingReturns?.v ? "text-amber-600" : "text-green-600" },
          { label: "Reviews to Moderate", value: pendingReviews?.v || 0, color: pendingReviews?.v ? "text-amber-600" : "text-green-600" },
        ].map((alert) => (
          <div key={alert.label} className="rounded-xl border border-stone-200 bg-white px-5 py-4 flex items-center justify-between">
            <p className="text-sm text-stone-600">{alert.label}</p>
            <p className={`text-xl font-bold ${alert.color}`}>{alert.value}</p>
          </div>
        ))}
      </div>

      <DashboardCharts dailyRevenue={dailyRevenue} statusData={statusData} sourceData={sourceData} />

      <div className="rounded-xl border border-stone-200 bg-white">
        <div className="px-5 py-4 border-b border-stone-100">
          <h3 className="text-sm font-semibold text-stone-900">Recent Orders</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[600px]">
            <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-400 border-b border-stone-100">
              <tr>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order) => (
                <tr key={order.id} className="border-b border-stone-50 last:border-0 hover:bg-stone-50/50">
                  <td className="px-5 py-3 text-sm font-medium text-stone-900">#{order.id}</td>
                  <td className="px-5 py-3 text-sm text-stone-600">{order.customerEmail}</td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                      order.status === "paid" ? "bg-green-50 text-green-700"
                        : order.status === "shipped" ? "bg-blue-50 text-blue-700"
                        : order.status === "cancelled" ? "bg-red-50 text-red-700"
                        : "bg-stone-100 text-stone-600"
                    }`}>{order.status}</span>
                  </td>
                  <td className="px-5 py-3 text-sm font-medium text-stone-900">{formatPrice(order.totalCents)}</td>
                  <td className="px-5 py-3 text-sm text-stone-500">{order.createdAt.toLocaleDateString()}</td>
                </tr>
              ))}
              {recentOrders.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-sm text-stone-400">No orders yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
