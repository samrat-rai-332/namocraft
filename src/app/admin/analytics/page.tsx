import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { experimentEvents, marketingEvents, orders } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-access";
import { formatPrice } from "@/lib/utils";
import { AnalyticsCharts } from "./AnalyticsCharts";

export const metadata = { title: "Admin Analytics" };

function getDateDaysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function pctChange(current: number, previous: number) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

export default async function AdminAnalyticsPage() {
  await requireAdmin();

  const currentStart = getDateDaysAgo(30);
  const previousStart = getDateDaysAgo(60);

  const [currentRevenueAgg] = await db.select({ value: sql<number>`coalesce(sum(${orders.totalCents}), 0)` }).from(orders).where(gte(orders.createdAt, currentStart));
  const [previousRevenueAgg] = await db.select({ value: sql<number>`coalesce(sum(${orders.totalCents}), 0)` }).from(orders).where(and(gte(orders.createdAt, previousStart), lt(orders.createdAt, currentStart)));
  const [currentOrdersAgg] = await db.select({ value: sql<number>`count(*)` }).from(orders).where(gte(orders.createdAt, currentStart));
  const [previousOrdersAgg] = await db.select({ value: sql<number>`count(*)` }).from(orders).where(and(gte(orders.createdAt, previousStart), lt(orders.createdAt, currentStart)));

  const checkoutStarted = await db.select({ value: sql<number>`count(*)` }).from(marketingEvents).where(and(eq(marketingEvents.event, "checkout_started"), gte(marketingEvents.createdAt, currentStart)));
  const purchaseCompleted = await db.select({ value: sql<number>`count(*)` }).from(marketingEvents).where(and(eq(marketingEvents.event, "purchase_completed"), gte(marketingEvents.createdAt, currentStart)));

  const sourceBreakdown = await db
    .select({ source: marketingEvents.source, event: marketingEvents.event, value: sql<number>`count(*)` })
    .from(marketingEvents)
    .where(gte(marketingEvents.createdAt, currentStart))
    .groupBy(marketingEvents.source, marketingEvents.event)
    .orderBy(desc(sql`count(*)`));

  const experimentBreakdown = await db
    .select({ experimentKey: experimentEvents.experimentKey, variant: experimentEvents.variant, eventType: experimentEvents.eventType, value: sql<number>`count(*)` })
    .from(experimentEvents)
    .where(gte(experimentEvents.createdAt, currentStart))
    .groupBy(experimentEvents.experimentKey, experimentEvents.variant, experimentEvents.eventType)
    .orderBy(experimentEvents.experimentKey, experimentEvents.variant, experimentEvents.eventType);

  // Daily events for chart
  const dailyEvents = await db
    .select({
      day: sql<string>`to_char(${marketingEvents.createdAt}, 'MM/DD')`,
      count: sql<number>`count(*)`,
    })
    .from(marketingEvents)
    .where(gte(marketingEvents.createdAt, currentStart))
    .groupBy(sql`to_char(${marketingEvents.createdAt}, 'MM/DD')`, sql`date_trunc('day', ${marketingEvents.createdAt})`)
    .orderBy(sql`date_trunc('day', ${marketingEvents.createdAt})`);

  // Source distribution for pie chart
  const sourceDistribution = await db
    .select({ source: marketingEvents.source, count: sql<number>`count(*)` })
    .from(marketingEvents)
    .where(gte(marketingEvents.createdAt, currentStart))
    .groupBy(marketingEvents.source)
    .orderBy(desc(sql`count(*)`))
    .limit(8);

  const currentRevenue = Number(currentRevenueAgg?.value || 0);
  const previousRevenue = Number(previousRevenueAgg?.value || 0);
  const currentOrders = Number(currentOrdersAgg?.value || 0);
  const previousOrders = Number(previousOrdersAgg?.value || 0);
  const currentAov = currentOrders > 0 ? Math.round(currentRevenue / currentOrders) : 0;
  const previousAov = previousOrders > 0 ? Math.round(previousRevenue / previousOrders) : 0;
  const checkoutCount = Number(checkoutStarted[0]?.value || 0);
  const purchaseCount = Number(purchaseCompleted[0]?.value || 0);
  const checkoutConversionPct = checkoutCount > 0 ? (purchaseCount / checkoutCount) * 100 : 0;

  const dailyEventsData = dailyEvents.map((r) => ({ day: r.day, events: Number(r.count) }));
  const sourceData = sourceDistribution.map((r) => ({ name: (r.source || "unknown").toUpperCase(), value: Number(r.count) }));

  // Experiment chart data
  const experimentChartData: Record<string, { experiment: string; [variant: string]: string | number }> = {};
  for (const row of experimentBreakdown) {
    if (row.eventType !== "impression") continue;
    const key = row.experimentKey;
    if (!experimentChartData[key]) experimentChartData[key] = { experiment: key };
    experimentChartData[key][row.variant] = Number(row.value);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Analytics</h1>
        <p className="text-sm text-stone-500 mt-1">30-day performance snapshot with attribution and experiments.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: "Revenue (30d)", value: formatPrice(currentRevenue), delta: pctChange(currentRevenue, previousRevenue) },
          { label: "Orders (30d)", value: String(currentOrders), delta: pctChange(currentOrders, previousOrders) },
          { label: "AOV (30d)", value: formatPrice(currentAov), delta: pctChange(currentAov, previousAov) },
          { label: "Checkout Conversion", value: `${checkoutConversionPct.toFixed(1)}%`, delta: 0, extra: `${checkoutCount} starts / ${purchaseCount} purchases` },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-stone-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">{kpi.label}</p>
            <p className="mt-2 text-2xl font-bold text-stone-900">{kpi.value}</p>
            <p className="mt-1 text-xs text-stone-500">
              {"extra" in kpi ? (
                kpi.extra
              ) : (
                <><span className={kpi.delta > 0 ? "text-green-600" : kpi.delta < 0 ? "text-red-600" : "text-stone-400"}>{kpi.delta >= 0 ? "+" : ""}{kpi.delta.toFixed(1)}%</span> vs previous 30d</>
              )}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <AnalyticsCharts
        dailyEvents={dailyEventsData}
        sourceData={sourceData}
        experimentData={Object.values(experimentChartData)}
      />

      {/* Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide mb-4">Lifecycle Source Breakdown</h2>
          <div className="space-y-1">
            {sourceBreakdown.slice(0, 16).map((row, idx) => (
              <div key={`${row.source}-${row.event}-${idx}`} className="flex items-center justify-between text-sm border-b border-stone-50 py-2.5">
                <span className="text-stone-600">{(row.source || "unknown").toUpperCase()} &middot; {row.event}</span>
                <span className="font-semibold text-stone-900">{Number(row.value)}</span>
              </div>
            ))}
            {sourceBreakdown.length === 0 && <p className="text-sm text-stone-400">No lifecycle events tracked yet.</p>}
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide mb-4">Experiment Performance</h2>
          <div className="space-y-1">
            {experimentBreakdown.map((row, idx) => (
              <div key={`${row.experimentKey}-${row.variant}-${row.eventType}-${idx}`} className="flex items-center justify-between text-sm border-b border-stone-50 py-2.5">
                <span className="text-stone-600">{row.experimentKey} / {row.variant} / {row.eventType}</span>
                <span className="font-semibold text-stone-900">{Number(row.value)}</span>
              </div>
            ))}
            {experimentBreakdown.length === 0 && <p className="text-sm text-stone-400">No experiment events tracked yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
