import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import type { WidgetConfig, WidgetData } from "../types";

interface PieChartWidgetProps {
  widget: WidgetConfig;
  data?: WidgetData | null;
  isLoading?: boolean;
}

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "#8884d8",
  "#82ca9d",
  "#ffc658",
];

export function PieChartWidget({ widget, data, isLoading }: PieChartWidgetProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        Loading...
      </div>
    );
  }

  if (!data || !data.rows.length) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        {widget.data_source?.table_full_name
          ? "No data available"
          : "Configure data source"}
      </div>
    );
  }

  const nameKey = widget.x_axis || data.columns[0]?.name;
  const valueKey = widget.y_axis || data.columns[1]?.name || "value";

  const chartData = data.rows.map((row) => {
    const obj: Record<string, unknown> = {};
    data.columns.forEach((col, idx) => {
      obj[col.name] = row[idx];
    });
    return obj;
  });

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={chartData}
          dataKey={valueKey}
          nameKey={nameKey}
          cx="50%"
          cy="50%"
          outerRadius="70%"
          label={({ name, percent }) => `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`}
          labelLine={false}
        >
          {chartData.map((_, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--popover))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "6px",
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
