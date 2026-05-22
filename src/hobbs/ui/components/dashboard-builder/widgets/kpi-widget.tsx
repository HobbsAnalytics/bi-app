import type { WidgetConfig, WidgetData } from "../types";

interface KpiWidgetProps {
  widget: WidgetConfig;
  data?: WidgetData | null;
  isLoading?: boolean;
}

function formatValue(value: unknown, format?: string | null): string {
  if (value === null || value === undefined) return "-";

  const num = typeof value === "number" ? value : parseFloat(String(value));
  if (isNaN(num)) return String(value);

  // Simple format patterns
  if (format === "$,.2f" || format === "currency") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(num);
  }
  if (format === ",.0f" || format === "number") {
    return new Intl.NumberFormat("en-US").format(Math.round(num));
  }
  if (format === ",.2f") {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  }
  if (format === "%") {
    return new Intl.NumberFormat("en-US", {
      style: "percent",
      minimumFractionDigits: 1,
    }).format(num);
  }

  return new Intl.NumberFormat("en-US").format(num);
}

export function KpiWidget({ widget, data, isLoading }: KpiWidgetProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
        Loading...
      </div>
    );
  }

  if (!data || !data.rows.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-center px-2">
        {widget.data_source?.table_full_name
          ? "No data"
          : "Configure data source"}
      </div>
    );
  }

  // Get the KPI value from the first row
  const kpiColumn = widget.kpi_column || data.columns[0]?.name;
  const colIndex = data.columns.findIndex((c) => c.name === kpiColumn);
  const value = colIndex >= 0 ? data.rows[0][colIndex] : data.rows[0][0];

  return (
    <div className="flex flex-col items-center justify-center h-full gap-1">
      <span className="text-3xl font-bold">
        {formatValue(value, widget.kpi_format)}
      </span>
      {widget.kpi_label && (
        <span className="text-sm text-muted-foreground">
          {widget.kpi_label}
        </span>
      )}
    </div>
  );
}
