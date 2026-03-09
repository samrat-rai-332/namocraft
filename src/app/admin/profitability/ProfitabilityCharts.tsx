"use client";

import { ChartCard, SimpleBarChart, SimpleDonutChart } from "@/components/admin/AdminCharts";

type Props = {
  categoryChartData: { name: string; revenue: number; cost: number; margin: number }[];
  productChartData: { name: string; margin: number }[];
  marginPieData: { name: string; value: number }[];
};

export function ProfitabilityCharts({ categoryChartData, productChartData, marginPieData }: Props) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2">
        <ChartCard title="Category Revenue vs Cost" subtitle="Revenue and cost breakdown by category">
          {categoryChartData.length > 0 ? (
            <SimpleBarChart
              data={categoryChartData}
              bars={[
                { dataKey: "revenue", color: "#B45309", name: "Revenue" },
                { dataKey: "cost", color: "#D6D3D1", name: "Cost" },
              ]}
              xKey="name"
              height={250}
            />
          ) : (
            <div className="h-[250px] flex items-center justify-center text-sm text-stone-400">No data yet</div>
          )}
        </ChartCard>
      </div>

      <ChartCard title="Cost vs Margin Split" subtitle="Overall margin breakdown">
        {marginPieData[0]?.value || marginPieData[1]?.value ? (
          <SimpleDonutChart data={marginPieData} height={250} />
        ) : (
          <div className="h-[250px] flex items-center justify-center text-sm text-stone-400">No data yet</div>
        )}
      </ChartCard>

      {productChartData.length > 0 && (
        <div className="lg:col-span-3">
          <ChartCard title="Top Product Margin %" subtitle="Margin percentage for top 10 products">
            <SimpleBarChart
              data={productChartData}
              bars={[{ dataKey: "margin", color: "#16A34A", name: "Margin %" }]}
              xKey="name"
              height={220}
            />
          </ChartCard>
        </div>
      )}
    </div>
  );
}
