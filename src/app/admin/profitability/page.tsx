import { and, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { categories, orderItems, orders, products } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-access";
import { formatPrice } from "@/lib/utils";
import { ProfitabilityCharts } from "./ProfitabilityCharts";

export const metadata = { title: "Admin Profitability" };

type Metric = { key: string; revenueCents: number; costCents: number; marginCents: number; marginPct: number };

export default async function AdminProfitabilityPage() {
  await requireAdmin();

  const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

  const rows = await db
    .select({
      productId: orderItems.productId,
      productName: orderItems.productName,
      quantity: orderItems.quantity,
      unitPriceCents: orderItems.unitPriceCents,
      categoryId: products.categoryId,
      categoryName: categories.name,
      productCostCents: products.costCents,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .leftJoin(products, eq(orderItems.productId, products.id))
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(gte(orders.createdAt, since), eq(orders.status, "paid")));

  const productMap = new Map<string, Metric>();
  const categoryMap = new Map<string, Metric>();

  for (const row of rows) {
    const revenueCents = row.unitPriceCents * row.quantity;
    const costPerUnit = row.productCostCents ?? Math.floor(row.unitPriceCents * 0.55);
    const costCents = costPerUnit * row.quantity;
    const marginCents = revenueCents - costCents;

    const productKey = `${row.productId || 0}:${row.productName}`;
    const ep = productMap.get(productKey) || { key: row.productName, revenueCents: 0, costCents: 0, marginCents: 0, marginPct: 0 };
    ep.revenueCents += revenueCents; ep.costCents += costCents; ep.marginCents += marginCents;
    productMap.set(productKey, ep);

    const categoryKey = row.categoryName || "Uncategorized";
    const ec = categoryMap.get(categoryKey) || { key: categoryKey, revenueCents: 0, costCents: 0, marginCents: 0, marginPct: 0 };
    ec.revenueCents += revenueCents; ec.costCents += costCents; ec.marginCents += marginCents;
    categoryMap.set(categoryKey, ec);
  }

  const finalize = (metrics: Metric[]) =>
    metrics.map((m) => ({ ...m, marginPct: m.revenueCents > 0 ? (m.marginCents / m.revenueCents) * 100 : 0 })).sort((a, b) => b.marginCents - a.marginCents);

  const productMetrics = finalize(Array.from(productMap.values()));
  const categoryMetrics = finalize(Array.from(categoryMap.values()));

  const totalRevenue = categoryMetrics.reduce((s, m) => s + m.revenueCents, 0);
  const totalCost = categoryMetrics.reduce((s, m) => s + m.costCents, 0);
  const totalMargin = totalRevenue - totalCost;
  const totalMarginPct = totalRevenue > 0 ? (totalMargin / totalRevenue) * 100 : 0;

  // Chart data
  const categoryChartData = categoryMetrics.map((m) => ({ name: m.key, revenue: m.revenueCents / 100, cost: m.costCents / 100, margin: m.marginCents / 100 }));
  const productChartData = productMetrics.slice(0, 10).map((m) => ({ name: m.key.length > 20 ? m.key.slice(0, 20) + "..." : m.key, margin: m.marginPct }));
  const marginPieData = [{ name: "Cost", value: totalCost / 100 }, { name: "Margin", value: totalMargin / 100 }];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Profitability</h1>
        <p className="text-sm text-stone-500 mt-1">Estimated contribution margin over the last 90 days.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Revenue</p>
          <p className="mt-2 text-2xl font-bold text-stone-900">{formatPrice(totalRevenue)}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Est. Cost</p>
          <p className="mt-2 text-2xl font-bold text-stone-900">{formatPrice(totalCost)}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Gross Margin</p>
          <p className="mt-2 text-2xl font-bold text-green-600">{formatPrice(totalMargin)}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Margin %</p>
          <p className="mt-2 text-2xl font-bold text-stone-900">{totalMarginPct.toFixed(1)}%</p>
        </div>
      </div>

      <ProfitabilityCharts
        categoryChartData={categoryChartData}
        productChartData={productChartData}
        marginPieData={marginPieData}
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide mb-4">Top Product Margins</h2>
          <div className="space-y-1">
            {productMetrics.slice(0, 12).map((m) => (
              <div key={m.key} className="border-b border-stone-50 py-2.5 text-sm flex items-center justify-between gap-4">
                <span className="text-stone-700 line-clamp-1">{m.key}</span>
                <div className="text-right shrink-0">
                  <span className="font-semibold text-stone-900">{formatPrice(m.marginCents)}</span>
                  <span className={`ml-2 text-xs ${m.marginPct >= 40 ? "text-green-600" : m.marginPct >= 20 ? "text-amber-600" : "text-red-600"}`}>
                    {m.marginPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
            {productMetrics.length === 0 && <p className="text-sm text-stone-400">No paid orders yet.</p>}
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide mb-4">Category Margins</h2>
          <div className="space-y-1">
            {categoryMetrics.map((m) => (
              <div key={m.key} className="border-b border-stone-50 py-2.5 text-sm flex items-center justify-between gap-4">
                <span className="text-stone-700">{m.key}</span>
                <div className="text-right shrink-0">
                  <span className="font-semibold text-stone-900">{formatPrice(m.marginCents)}</span>
                  <span className={`ml-2 text-xs ${m.marginPct >= 40 ? "text-green-600" : m.marginPct >= 20 ? "text-amber-600" : "text-red-600"}`}>
                    {m.marginPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
            {categoryMetrics.length === 0 && <p className="text-sm text-stone-400">No paid orders yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
