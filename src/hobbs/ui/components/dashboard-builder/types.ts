export type WidgetType = "bar_chart" | "line_chart" | "pie_chart" | "table" | "kpi" | "text";
export type AggregationType = "SUM" | "AVG" | "COUNT" | "MIN" | "MAX" | "NONE";

export interface WidgetLayout {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WidgetDataSource {
  table_full_name: string;
  columns: string[];
  filters?: Array<{
    column: string;
    operator: string;
    value?: string | null;
  }>;
  group_by?: string | null;
  aggregation: AggregationType;
  aggregation_column?: string | null;
  order_by?: string | null;
  order_direction: "ASC" | "DESC";
  limit: number;
}

export interface WidgetConfig {
  id: string;
  type: WidgetType;
  title: string;
  data_source?: WidgetDataSource | null;
  x_axis?: string | null;
  y_axis?: string | null;
  color_by?: string | null;
  kpi_column?: string | null;
  kpi_format?: string | null;
  kpi_label?: string | null;
  text_content?: string | null;
  layout: WidgetLayout;
}

export interface WidgetData {
  widget_id: string;
  columns: Array<{ name: string; type_text: string; position: number }>;
  rows: Array<Array<unknown>>;
  execution_time_ms: number;
}

export const WIDGET_TYPE_INFO: Record<WidgetType, { label: string; icon: string; defaultSize: { w: number; h: number } }> = {
  bar_chart: { label: "Bar Chart", icon: "BarChart3", defaultSize: { w: 4, h: 3 } },
  line_chart: { label: "Line Chart", icon: "LineChart", defaultSize: { w: 4, h: 3 } },
  pie_chart: { label: "Pie Chart", icon: "PieChart", defaultSize: { w: 3, h: 3 } },
  table: { label: "Table", icon: "Table", defaultSize: { w: 6, h: 4 } },
  kpi: { label: "KPI Card", icon: "Hash", defaultSize: { w: 2, h: 2 } },
  text: { label: "Text", icon: "Type", defaultSize: { w: 3, h: 2 } },
};

export function createDefaultWidget(type: WidgetType, id: string, position: { x: number; y: number }): WidgetConfig {
  const info = WIDGET_TYPE_INFO[type];
  return {
    id,
    type,
    title: `New ${info.label}`,
    data_source: type === "text" ? null : {
      table_full_name: "",
      columns: [],
      aggregation: "NONE",
      order_direction: "ASC",
      limit: 100,
    },
    layout: {
      x: position.x,
      y: position.y,
      w: info.defaultSize.w,
      h: info.defaultSize.h,
    },
    text_content: type === "text" ? "Enter your text here..." : null,
  };
}
