"use client";

import {
  ChartCard,
  SimpleAreaChart,
  SimpleBarChart,
  SimpleDonutChart,
} from "@/components/admin/AdminCharts";

type Props = {
  dailyEvents: { day: string; events: number }[];
  sourceData: { name: string; value: number }[];
  experimentData: Record<string, string | number>[];
};

export function AnalyticsCharts({ dailyEvents, sourceData, experimentData }: Props) {
  // Extract unique variant names from experiment data
  const variantKeys = new Set<string>();
  for (const row of experimentData) {
    for (const key of Object.keys(row)) {
      if (key !== "experiment") variantKeys.add(key);
    }
  }
  const COLORS = ["#B45309", "#D97706", "#F59E0B", "#78716C", "#44403C"];
  const variantBars = Array.from(variantKeys).map((key, i) => ({
    dataKey: key,
    color: COLORS[i % COLORS.length],
    name: key,
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <ChartCard title="Daily Marketing Events" subtitle="All events per day, last 30 days">
        {dailyEvents.length > 0 ? (
          <SimpleAreaChart data={dailyEvents} dataKey="events" xKey="day" color="#D97706" height={240} />
        ) : (
          <div className="h-[240px] flex items-center justify-center text-sm text-stone-400">No event data yet</div>
        )}
      </ChartCard>

      <ChartCard title="Event Sources" subtitle="Distribution by source (30d)">
        {sourceData.length > 0 ? (
          <SimpleDonutChart data={sourceData} height={240} />
        ) : (
          <div className="h-[240px] flex items-center justify-center text-sm text-stone-400">No source data yet</div>
        )}
      </ChartCard>

      {experimentData.length > 0 && (
        <div className="lg:col-span-2">
          <ChartCard title="Experiment Impressions by Variant" subtitle="Comparing A/B test variants">
            <SimpleBarChart
              data={experimentData}
              bars={variantBars}
              xKey="experiment"
              height={240}
            />
          </ChartCard>
        </div>
      )}
    </div>
  );
}
