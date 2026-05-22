import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface RevenueByStatusItem {
  line_status: string;
  total_revenue: number;
  order_count: number;
}

interface RevenueStatusPieChartProps {
  data: RevenueByStatusItem[];
}

const STATUS_LABELS: Record<string, string> = {
  O: "Open",
  F: "Fulfilled",
};

const COLORS = [
  "#3b82f6",
  "#ef4444",
  "#22c55e",
  "#a855f7",
];

export function RevenueStatusPieChart({ data }: RevenueStatusPieChartProps) {
  const formattedData = data.map((item) => ({
    ...item,
    name: STATUS_LABELS[item.line_status] ?? item.line_status,
    revenue_b: item.total_revenue / 1_000_000_000,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={formattedData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          dataKey="revenue_b"
          nameKey="name"
          label={({ name, percent }: { name: string; percent: number }) =>
            `${name} ${(percent * 100).toFixed(0)}%`
          }
          labelLine={false}
        >
          {formattedData.map((_entry, index) => (
            <Cell
              key={`cell-${index}`}
              fill={COLORS[index % COLORS.length]}
            />
          ))}
        </Pie>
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
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
