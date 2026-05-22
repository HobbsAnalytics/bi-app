import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CatalogSelector } from "@/components/report-builder/catalog-selector";
import { ColumnSelector } from "@/components/report-builder/column-selector";
import { RefreshCw } from "lucide-react";
import type { WidgetConfig, AggregationType } from "./types";

interface WidgetConfigPanelProps {
  widget: WidgetConfig | null;
  onWidgetUpdate: (widget: WidgetConfig) => void;
  onRefreshData: (widgetId: string) => void;
}

export function WidgetConfigPanel({
  widget,
  onWidgetUpdate,
  onRefreshData,
}: WidgetConfigPanelProps) {
  const [catalog, setCatalog] = useState<string | null>(null);
  const [schema, setSchema] = useState<string | null>(null);
  const [table, setTable] = useState<string | null>(null);

  // Reset local state when widget changes
  useEffect(() => {
    if (widget?.data_source?.table_full_name) {
      const parts = widget.data_source.table_full_name.split(".");
      if (parts.length === 3) {
        setCatalog(parts[0]);
        setSchema(parts[1]);
        setTable(parts[2]);
      }
    } else {
      setCatalog(null);
      setSchema(null);
      setTable(null);
    }
  }, [widget?.id]);

  if (!widget) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Widget Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Select a widget to configure it
          </p>
        </CardContent>
      </Card>
    );
  }

  const handleTitleChange = (title: string) => {
    onWidgetUpdate({ ...widget, title });
  };

  const handleTableChange = (tableName: string | null, fullName: string | null) => {
    setTable(tableName);
    if (fullName && widget.data_source) {
      onWidgetUpdate({
        ...widget,
        data_source: {
          ...widget.data_source,
          table_full_name: fullName,
          columns: [],
        },
        x_axis: null,
        y_axis: null,
      });
    }
  };

  const handleColumnsChange = (columns: string[]) => {
    if (widget.data_source) {
      onWidgetUpdate({
        ...widget,
        data_source: {
          ...widget.data_source,
          columns,
        },
      });
    }
  };

  const handleAggregationChange = (aggregation: AggregationType) => {
    if (widget.data_source) {
      onWidgetUpdate({
        ...widget,
        data_source: {
          ...widget.data_source,
          aggregation,
        },
      });
    }
  };

  const handleGroupByChange = (groupBy: string) => {
    if (widget.data_source) {
      onWidgetUpdate({
        ...widget,
        data_source: {
          ...widget.data_source,
          group_by: groupBy || null,
        },
        x_axis: groupBy || null,
      });
    }
  };

  const handleAggColumnChange = (col: string) => {
    if (widget.data_source) {
      onWidgetUpdate({
        ...widget,
        data_source: {
          ...widget.data_source,
          aggregation_column: col || null,
        },
        y_axis: "value",
      });
    }
  };

  const handleTextContentChange = (text: string) => {
    onWidgetUpdate({ ...widget, text_content: text });
  };

  const handleKpiColumnChange = (col: string) => {
    onWidgetUpdate({ ...widget, kpi_column: col || null });
  };

  const handleKpiFormatChange = (format: string) => {
    onWidgetUpdate({ ...widget, kpi_format: format || null });
  };

  const handleKpiLabelChange = (label: string) => {
    onWidgetUpdate({ ...widget, kpi_label: label || null });
  };

  const isChartWidget = ["bar_chart", "line_chart", "pie_chart"].includes(widget.type);
  const needsDataSource = widget.type !== "text";

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">
          Configure: {widget.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Title */}
        <div className="space-y-2">
          <Label htmlFor="widget-title">Title</Label>
          <Input
            id="widget-title"
            value={widget.title}
            onChange={(e) => handleTitleChange(e.target.value)}
          />
        </div>

        {/* Text widget content */}
        {widget.type === "text" && (
          <div className="space-y-2">
            <Label htmlFor="text-content">Content</Label>
            <Textarea
              id="text-content"
              value={widget.text_content || ""}
              onChange={(e) => handleTextContentChange(e.target.value)}
              rows={4}
            />
          </div>
        )}

        {/* Data Source for non-text widgets */}
        {needsDataSource && (
          <>
            <div className="space-y-2">
              <Label>Data Source</Label>
              <CatalogSelector
                catalog={catalog}
                schema={schema}
                table={table}
                onCatalogChange={setCatalog}
                onSchemaChange={setSchema}
                onTableChange={handleTableChange}
              />
            </div>

            {widget.data_source?.table_full_name && (
              <>
                <div className="space-y-2">
                  <Label>Columns</Label>
                  <ColumnSelector
                    tableFullName={widget.data_source.table_full_name}
                    selectedColumns={widget.data_source.columns}
                    onColumnsChange={handleColumnsChange}
                  />
                </div>

                {/* Chart-specific: aggregation */}
                {isChartWidget && (
                  <>
                    <div className="space-y-2">
                      <Label>Group By (X-Axis)</Label>
                      <Select
                        value={widget.data_source.group_by || ""}
                        onValueChange={handleGroupByChange}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select column" />
                        </SelectTrigger>
                        <SelectContent>
                          {widget.data_source.columns.map((col) => (
                            <SelectItem key={col} value={col}>
                              {col}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Aggregation</Label>
                      <Select
                        value={widget.data_source.aggregation}
                        onValueChange={(v) => handleAggregationChange(v as AggregationType)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">None</SelectItem>
                          <SelectItem value="SUM">Sum</SelectItem>
                          <SelectItem value="AVG">Average</SelectItem>
                          <SelectItem value="COUNT">Count</SelectItem>
                          <SelectItem value="MIN">Min</SelectItem>
                          <SelectItem value="MAX">Max</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {widget.data_source.aggregation !== "NONE" && (
                      <div className="space-y-2">
                        <Label>Aggregate Column (Y-Axis)</Label>
                        <Select
                          value={widget.data_source.aggregation_column || ""}
                          onValueChange={handleAggColumnChange}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select column" />
                          </SelectTrigger>
                          <SelectContent>
                            {widget.data_source.columns.map((col) => (
                              <SelectItem key={col} value={col}>
                                {col}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </>
                )}

                {/* KPI-specific */}
                {widget.type === "kpi" && (
                  <>
                    <div className="space-y-2">
                      <Label>KPI Column</Label>
                      <Select
                        value={widget.kpi_column || ""}
                        onValueChange={handleKpiColumnChange}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select column" />
                        </SelectTrigger>
                        <SelectContent>
                          {widget.data_source.columns.map((col) => (
                            <SelectItem key={col} value={col}>
                              {col}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Format</Label>
                      <Select
                        value={widget.kpi_format || ""}
                        onValueChange={handleKpiFormatChange}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select format" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value=",.0f">Number (1,234)</SelectItem>
                          <SelectItem value=",.2f">Decimal (1,234.56)</SelectItem>
                          <SelectItem value="$,.2f">Currency ($1,234.56)</SelectItem>
                          <SelectItem value="%">Percentage (12.3%)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Label</Label>
                      <Input
                        value={widget.kpi_label || ""}
                        onChange={(e) => handleKpiLabelChange(e.target.value)}
                        placeholder="e.g., Total Revenue"
                      />
                    </div>
                  </>
                )}

                {/* Refresh button */}
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => onRefreshData(widget.id)}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh Data
                </Button>
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
