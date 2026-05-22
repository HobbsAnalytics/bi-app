import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface DiscountByReturnFlagItem {
  return_flag: string;
  avg_discount: number;
  avg_tax: number;
  item_count: number;
}

interface DiscountReturnFlagChartProps {
  data: DiscountByReturnFlagItem[];
}

const FLAG_LABELS: Record<string, string> = {
  A: "Returned (A)",
  N: "Not Returned (N)",
  R: "Returned (R)",
};

export function DiscountReturnFlagChart({
  data,
}: DiscountReturnFlagChartProps) {
  const formattedData = data.map((item) => ({
    ...item,
    label: FLAG_LABELS[item.return_flag] ?? item.return_flag,
    avg_discount_pct: item.avg_discount * 100,
    avg_tax_pct: item.avg_tax * 100,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart
        data={formattedData}
        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey="label"
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
        />
        <YAxis
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          tickFormatter={(value) => `${value.toFixed(0)}%`}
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
            `${typeof value === "number" ? value.toFixed(2) : value}%`,
          ]}
        />
        <Legend />
        <Bar
          dataKey="avg_discount_pct"
          name="Avg Discount"
          fill="#3b82f6"
          radius={[4, 4, 0, 0]}
        />
        <Bar
          dataKey="avg_tax_pct"
          name="Avg Tax"
          fill="#ef4444"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
