import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface RevenueByShipmodeItem {
  shipmode: string;
  total_revenue: number;
  order_count: number;
}

interface RevenueBarChartProps {
  data: RevenueByShipmodeItem[];
}

export function RevenueBarChart({ data }: RevenueBarChartProps) {
  const formattedData = data.map((item) => ({
    ...item,
    total_revenue: item.total_revenue / 1_000_000_000,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart
        data={formattedData}
        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey="shipmode"
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
        />
        <YAxis
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          tickFormatter={(value) => `$${value.toFixed(0)}B`}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card) / 0.95)",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--radius)",
            zIndex: 50,
          }}
          labelStyle={{ color: "hsl(var(--foreground))" }}
          formatter={(value) => [
            `$${typeof value === "number" ? value.toFixed(2) : value}B`,
            "Revenue",
          ]}
        />
        <Bar
          dataKey="total_revenue"
          fill="#3b82f6"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
