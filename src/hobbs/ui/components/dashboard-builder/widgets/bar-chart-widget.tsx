import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import type { WidgetConfig, WidgetData } from "../types";

interface BarChartWidgetProps {
  widget: WidgetConfig;
  data?: WidgetData | null;
  isLoading?: boolean;
}

export function BarChartWidget({ widget, data, isLoading }: BarChartWidgetProps) {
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

  // Transform data for Recharts
  const xAxis = widget.x_axis || data.columns[0]?.name;
  const yAxis = widget.y_axis || data.columns[1]?.name || "value";

  const chartData = data.rows.map((row) => {
    const obj: Record<string, unknown> = {};
    data.columns.forEach((col, idx) => {
      obj[col.name] = row[idx];
    });
    return obj;
  });

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis dataKey={xAxis} tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--popover))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "6px",
          }}
        />
        <Bar dataKey={yAxis} fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
