import type { WidgetConfig, WidgetData } from "./types";
import {
  BarChartWidget,
  LineChartWidget,
  PieChartWidget,
  TableWidget,
  KpiWidget,
  TextWidget,
} from "./widgets";

interface WidgetRendererProps {
  widget: WidgetConfig;
  data?: WidgetData | null;
  isLoading?: boolean;
}

export function WidgetRenderer({ widget, data, isLoading }: WidgetRendererProps) {
  switch (widget.type) {
    case "bar_chart":
      return <BarChartWidget widget={widget} data={data} isLoading={isLoading} />;
    case "line_chart":
      return <LineChartWidget widget={widget} data={data} isLoading={isLoading} />;
    case "pie_chart":
      return <PieChartWidget widget={widget} data={data} isLoading={isLoading} />;
    case "table":
      return <TableWidget widget={widget} data={data} isLoading={isLoading} />;
    case "kpi":
      return <KpiWidget widget={widget} data={data} isLoading={isLoading} />;
    case "text":
      return <TextWidget widget={widget} />;
    default:
      return (
        <div className="flex items-center justify-center h-full text-muted-foreground">
          Unknown widget type
        </div>
      );
  }
}
