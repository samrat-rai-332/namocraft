"use client";

import {
  ChartCard,
  SimpleAreaChart,
  SimpleBarChart,
  SimpleDonutChart,
} from "@/components/admin/AdminCharts";

type Props = {
  dailyRevenue: { day: string; revenue: number; orders: number }[];
  statusData: { name: string; value: number }[];
  sourceData: { name: string; value: number }[];
};

export function DashboardCharts({ dailyRevenue, statusData, sourceData }: Props) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2">
        <ChartCard title="Revenue Trend" subtitle="Daily revenue over last 30 days">
          {dailyRevenue.length > 0 ? (
            <SimpleAreaChart data={dailyRevenue} dataKey="revenue" xKey="day" height={260} />
          ) : (
            <div className="h-[260px] flex items-center justify-center text-sm text-stone-400">
              No revenue data yet
            </div>
          )}
        </ChartCard>
      </div>

      <ChartCard title="Order Status" subtitle="All-time breakdown">
        {statusData.length > 0 ? (
          <SimpleDonutChart data={statusData} height={260} />
        ) : (
          <div className="h-[260px] flex items-center justify-center text-sm text-stone-400">
            No orders yet
          </div>
        )}
      </ChartCard>

      <div className="lg:col-span-2">
        <ChartCard title="Daily Orders" subtitle="Orders per day, last 30 days">
          {dailyRevenue.length > 0 ? (
            <SimpleBarChart
              data={dailyRevenue}
              bars={[{ dataKey: "orders", color: "#B45309", name: "Orders" }]}
              xKey="day"
              height={220}
            />
          ) : (
            <div className="h-[220px] flex items-center justify-center text-sm text-stone-400">
              No order data yet
            </div>
          )}
        </ChartCard>
      </div>

      <ChartCard title="Traffic Sources" subtitle="Marketing events by source (30d)">
        {sourceData.length > 0 ? (
          <SimpleDonutChart data={sourceData} height={220} />
        ) : (
          <div className="h-[220px] flex items-center justify-center text-sm text-stone-400">
            No source data yet
          </div>
        )}
      </ChartCard>
    </div>
  );
}
