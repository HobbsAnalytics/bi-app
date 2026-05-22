import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import type { WidgetConfig, WidgetData } from "../types";

interface LineChartWidgetProps {
  widget: WidgetConfig;
  data?: WidgetData | null;
  isLoading?: boolean;
}

export function LineChartWidget({ widget, data, isLoading }: LineChartWidgetProps) {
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
      <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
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
        <Line
          type="monotone"
          dataKey={yAxis}
          stroke="hsl(var(--primary))"
          strokeWidth={2}
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
