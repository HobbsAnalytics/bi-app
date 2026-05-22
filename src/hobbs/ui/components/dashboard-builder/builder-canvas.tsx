import { useCallback, useMemo } from "react";
import { GridLayout, verticalCompactor, type Layout } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { WidgetRenderer } from "./widget-renderer";
import type { WidgetConfig, WidgetData } from "./types";

interface BuilderCanvasProps {
  widgets: WidgetConfig[];
  widgetData: Record<string, WidgetData>;
  loadingWidgets: Set<string>;
  selectedWidgetId: string | null;
  onWidgetSelect: (widgetId: string | null) => void;
  onLayoutChange: (widgetId: string, layout: { x: number; y: number; w: number; h: number }) => void;
  onWidgetRemove: (widgetId: string) => void;
  containerWidth: number;
}

export function BuilderCanvas({
  widgets,
  widgetData,
  loadingWidgets,
  selectedWidgetId,
  onWidgetSelect,
  onLayoutChange,
  onWidgetRemove,
  containerWidth,
}: BuilderCanvasProps) {
  const layout: Layout = useMemo(() => widgets.map((w) => ({
    i: w.id,
    x: w.layout.x,
    y: w.layout.y,
    w: w.layout.w,
    h: w.layout.h,
    minW: 2,
    minH: 2,
  })), [widgets]);

  const handleLayoutChange = useCallback(
    (newLayout: Layout) => {
      newLayout.forEach((item) => {
        const widget = widgets.find((w) => w.id === item.i);
        if (widget) {
          const hasChanged =
            widget.layout.x !== item.x ||
            widget.layout.y !== item.y ||
            widget.layout.w !== item.w ||
            widget.layout.h !== item.h;
          if (hasChanged) {
            onLayoutChange(item.i, { x: item.x, y: item.y, w: item.w, h: item.h });
          }
        }
      });
    },
    [widgets, onLayoutChange]
  );

  if (widgets.length === 0) {
    return (
      <div className="flex items-center justify-center h-full border-2 border-dashed rounded-lg text-muted-foreground">
        <div className="text-center">
          <p className="text-lg mb-2">No widgets yet</p>
          <p className="text-sm">Add widgets from the palette on the left</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[600px] bg-muted/30 rounded-lg p-2">
      <GridLayout
        className="layout"
        layout={layout}
        width={containerWidth - 20}
        gridConfig={{
          cols: 12,
          rowHeight: 80,
          margin: [10, 10],
        }}
        dragConfig={{
          enabled: true,
          handle: ".widget-drag-handle",
        }}
        resizeConfig={{
          enabled: true,
        }}
        compactor={verticalCompactor}
        onLayoutChange={handleLayoutChange}
      >
        {widgets.map((widget) => (
          <div key={widget.id}>
            <Card
              className={cn(
                "h-full cursor-pointer transition-shadow",
                selectedWidgetId === widget.id && "ring-2 ring-primary shadow-lg"
              )}
              onClick={() => onWidgetSelect(widget.id)}
            >
              <CardHeader className="p-2 pb-0 flex flex-row items-center justify-between space-y-0">
                <div className="flex items-center gap-1">
                  <GripVertical className="h-4 w-4 text-muted-foreground widget-drag-handle cursor-move" />
                  <CardTitle className="text-sm font-medium truncate">
                    {widget.title}
                  </CardTitle>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={(e) => {
                    e.stopPropagation();
                    onWidgetRemove(widget.id);
                  }}
                >
                  <X className="h-3 w-3" />
                </Button>
              </CardHeader>
              <CardContent className="p-2 pt-1 h-[calc(100%-2.5rem)]">
                <WidgetRenderer
                  widget={widget}
                  data={widgetData[widget.id]}
                  isLoading={loadingWidgets.has(widget.id)}
                />
              </CardContent>
            </Card>
          </div>
        ))}
      </GridLayout>
    </div>
  );
}
