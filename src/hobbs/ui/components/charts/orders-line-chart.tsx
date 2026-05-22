import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface OrdersOverTimeItem {
  ship_date: string;
  total_orders: number;
  total_revenue: number;
}

interface OrdersLineChartProps {
  data: OrdersOverTimeItem[];
}

export function OrdersLineChart({ data }: OrdersLineChartProps) {
  const formattedData = data.map((item) => ({
    ...item,
    total_revenue: item.total_revenue / 1_000_000_000,
    display_date: new Date(item.ship_date).toLocaleDateString("en-US", {
      month: "short",
      year: "2-digit",
    }),
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart
        data={formattedData}
        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey="display_date"
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
        />
        <YAxis
          yAxisId="left"
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          tickFormatter={(value) => value >= 1000000 ? `${(value / 1000000).toFixed(1)}M` : value >= 1000 ? `${(value / 1000).toFixed(0)}K` : `${value}`}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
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
        />
        <Legend />
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="total_orders"
          stroke="#3b82f6"
          name="Orders"
          strokeWidth={2}
          dot={false}
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="total_revenue"
          stroke="#ef4444"
          name="Revenue (B)"
          strokeWidth={2}
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
