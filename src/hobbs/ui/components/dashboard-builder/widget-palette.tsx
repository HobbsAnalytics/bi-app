import { BarChart3, LineChart, PieChart, Table, Hash, Type } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { WidgetType } from "./types";
import { WIDGET_TYPE_INFO } from "./types";

interface WidgetPaletteProps {
  onAddWidget: (type: WidgetType) => void;
}

const ICONS: Record<WidgetType, React.ReactNode> = {
  bar_chart: <BarChart3 className="h-5 w-5" />,
  line_chart: <LineChart className="h-5 w-5" />,
  pie_chart: <PieChart className="h-5 w-5" />,
  table: <Table className="h-5 w-5" />,
  kpi: <Hash className="h-5 w-5" />,
  text: <Type className="h-5 w-5" />,
};

export function WidgetPalette({ onAddWidget }: WidgetPaletteProps) {
  const widgetTypes = Object.entries(WIDGET_TYPE_INFO) as [WidgetType, typeof WIDGET_TYPE_INFO[WidgetType]][];

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">Add Widget</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-2">
        {widgetTypes.map(([type, info]) => (
          <Button
            key={type}
            variant="outline"
            className="flex flex-col h-auto py-3 gap-1"
            onClick={() => onAddWidget(type)}
          >
            {ICONS[type]}
            <span className="text-xs">{info.label}</span>
          </Button>
        ))}
      </CardContent>
    </Card>
  );
}
