import { useState, useCallback, useRef, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { QueryErrorResetBoundary, useQueryClient } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";
import { LayoutGrid, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  BuilderCanvas,
  WidgetPalette,
  WidgetConfigPanel,
  DashboardToolbar,
  DashboardList,
  createDefaultWidget,
} from "@/components/dashboard-builder";
import type { WidgetConfig, WidgetType, WidgetData } from "@/components/dashboard-builder/types";
import {
  useListCustomDashboards,
  useCreateCustomDashboard,
  getCustomDashboard,
  useUpdateCustomDashboard,
  useDeleteCustomDashboard,
  useExecuteWidgetQuery,
  type DashboardListItemOut,
  type WidgetDataSourceIn,
} from "@/lib/api";

export const Route = createFileRoute("/_sidebar/builder")({
  component: () => <DashboardBuilderPage />,
});

function DashboardBuilderContent() {
  const queryClient = useQueryClient();
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(800);

  // View state
  const [isViewingList, setIsViewingList] = useState(true);
  const [currentDashboardId, setCurrentDashboardId] = useState<string | null>(null);

  // Dashboard state
  const [dashboardName, setDashboardName] = useState("Untitled Dashboard");
  const [widgets, setWidgets] = useState<WidgetConfig[]>([]);
  const [selectedWidgetId, setSelectedWidgetId] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  // Widget data state
  const [widgetData, setWidgetData] = useState<Record<string, WidgetData>>({});
  const [loadingWidgets, setLoadingWidgets] = useState<Set<string>>(new Set());

  // API hooks
  const listDashboards = useListCustomDashboards();
  const createDashboard = useCreateCustomDashboard();
  const updateDashboard = useUpdateCustomDashboard();
  const deleteDashboard = useDeleteCustomDashboard();
  const executeWidget = useExecuteWidgetQuery();

  // Measure container width for grid layout
  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        // Account for sidebar panels (palette + config = ~600px)
        const availableWidth = containerRef.current.offsetWidth - 300;
        setContainerWidth(Math.max(400, availableWidth));
      }
    };

    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, [isViewingList]);

  // Execute widget query
  const executeWidgetQuery = useCallback(
    async (widget: WidgetConfig) => {
      if (!widget.data_source?.table_full_name || !widget.data_source.columns.length) {
        return;
      }

      setLoadingWidgets((prev) => new Set(prev).add(widget.id));

      try {
        const dataSource: WidgetDataSourceIn = {
          table_full_name: widget.data_source.table_full_name,
          columns: widget.data_source.columns,
          filters: widget.data_source.filters as WidgetDataSourceIn["filters"],
          group_by: widget.data_source.group_by,
          aggregation: widget.data_source.aggregation,
          aggregation_column: widget.data_source.aggregation_column,
          order_by: widget.data_source.order_by,
          order_direction: widget.data_source.order_direction,
          limit: widget.data_source.limit,
        };

        const result = await executeWidget.mutateAsync({
          params: {},
          data: {
            widget_id: widget.id,
            data_source: dataSource,
          },
        });

        setWidgetData((prev) => ({
          ...prev,
          [widget.id]: result.data,
        }));
      } catch (error) {
        console.error("Failed to execute widget query:", error);
        toast.error("Failed to load widget data");
      } finally {
        setLoadingWidgets((prev) => {
          const next = new Set(prev);
          next.delete(widget.id);
          return next;
        });
      }
    },
    [executeWidget]
  );

  // Add widget
  const handleAddWidget = useCallback(
    (type: WidgetType) => {
      const id = `widget-${Date.now()}`;
      // Find the lowest available Y position
      const maxY = widgets.reduce((max, w) => Math.max(max, w.layout.y + w.layout.h), 0);
      const newWidget = createDefaultWidget(type, id, { x: 0, y: maxY });
      setWidgets((prev) => [...prev, newWidget]);
      setSelectedWidgetId(id);
      setHasChanges(true);
    },
    [widgets]
  );

  // Update widget
  const handleWidgetUpdate = useCallback((updatedWidget: WidgetConfig) => {
    setWidgets((prev) =>
      prev.map((w) => (w.id === updatedWidget.id ? updatedWidget : w))
    );
    setHasChanges(true);
  }, []);

  // Update widget layout
  const handleLayoutChange = useCallback(
    (widgetId: string, layout: { x: number; y: number; w: number; h: number }) => {
      setWidgets((prev) =>
        prev.map((w) => (w.id === widgetId ? { ...w, layout } : w))
      );
      setHasChanges(true);
    },
    []
  );

  // Remove widget
  const handleWidgetRemove = useCallback(
    (widgetId: string) => {
      setWidgets((prev) => prev.filter((w) => w.id !== widgetId));
      if (selectedWidgetId === widgetId) {
        setSelectedWidgetId(null);
      }
      setHasChanges(true);
    },
    [selectedWidgetId]
  );

  // Refresh widget data
  const handleRefreshData = useCallback(
    (widgetId: string) => {
      const widget = widgets.find((w) => w.id === widgetId);
      if (widget) {
        executeWidgetQuery(widget);
      }
    },
    [widgets, executeWidgetQuery]
  );

  // Refresh all widgets
  const handleRefreshAll = useCallback(() => {
    widgets.forEach((widget) => {
      if (widget.data_source?.table_full_name) {
        executeWidgetQuery(widget);
      }
    });
  }, [widgets, executeWidgetQuery]);

  // Save dashboard
  const handleSave = useCallback(async () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const dashboardData: any = {
        name: dashboardName,
        description: null,
        widgets: widgets,
      };

      if (currentDashboardId) {
        await updateDashboard.mutateAsync({
          params: { dashboard_id: currentDashboardId },
          data: dashboardData,
        });
      } else {
        const result = await createDashboard.mutateAsync({
          params: {},
          data: dashboardData,
        });
        setCurrentDashboardId(result.data.id);
      }

      setHasChanges(false);
      toast.success("Dashboard saved");
      queryClient.invalidateQueries({ queryKey: ["listCustomDashboards"] });
    } catch (error) {
      console.error("Failed to save dashboard:", error);
      toast.error("Failed to save dashboard");
    }
  }, [
    dashboardName,
    widgets,
    currentDashboardId,
    createDashboard,
    updateDashboard,
    queryClient,
  ]);

  // Create new dashboard
  const handleNew = useCallback(() => {
    setCurrentDashboardId(null);
    setDashboardName("Untitled Dashboard");
    setWidgets([]);
    setSelectedWidgetId(null);
    setWidgetData({});
    setHasChanges(false);
    setIsViewingList(false);
  }, []);

  // Open dashboard list
  const handleOpenList = useCallback(() => {
    setIsViewingList(true);
    listDashboards.refetch();
  }, [listDashboards]);

  // Load dashboard
  const handleSelectDashboard = useCallback(
    async (dashboardId: string) => {
      try {
        const result = await getCustomDashboard({ dashboard_id: dashboardId });

        // Templates open as an unsaved copy: clear the id so "save" creates a new
        // dashboard owned by the current user, and prefix the name.
        const isTemplate = result.data.is_template === true;

        setCurrentDashboardId(isTemplate ? null : dashboardId);
        setDashboardName(isTemplate ? `Copy of ${result.data.name}` : result.data.name);
        setWidgets(result.data.widgets as unknown as WidgetConfig[]);
        setSelectedWidgetId(null);
        setWidgetData({});
        setHasChanges(isTemplate);
        setIsViewingList(false);

        if (isTemplate) {
          toast.info("Opened template — save to create your own copy.");
        }

        // Load data for all widgets
        setTimeout(() => {
          (result.data.widgets as unknown as WidgetConfig[]).forEach((widget) => {
            if (widget.data_source?.table_full_name) {
              executeWidgetQuery(widget);
            }
          });
        }, 100);
      } catch (error) {
        console.error("Failed to load dashboard:", error);
        toast.error("Failed to load dashboard");
      }
    },
    [executeWidgetQuery]
  );

  // Delete dashboard
  const handleDeleteDashboard = useCallback(
    async (dashboardId: string) => {
      if (!confirm("Are you sure you want to delete this dashboard?")) {
        return;
      }

      try {
        await deleteDashboard.mutateAsync({
          params: { dashboard_id: dashboardId },
        });
        toast.success("Dashboard deleted");
        queryClient.invalidateQueries({ queryKey: ["listCustomDashboards"] });
      } catch (error) {
        console.error("Failed to delete dashboard:", error);
        toast.error("Failed to delete dashboard");
      }
    },
    [deleteDashboard, queryClient]
  );

  const selectedWidget = widgets.find((w) => w.id === selectedWidgetId) || null;

  return (
    <div ref={containerRef} className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex items-center gap-2 mb-4">
        <LayoutGrid className="h-6 w-6" />
        <h1 className="text-2xl font-bold">Dashboard Builder</h1>
      </div>

      <DashboardToolbar
        dashboardName={dashboardName}
        onNameChange={setDashboardName}
        onSave={handleSave}
        onNew={handleNew}
        onOpenList={handleOpenList}
        onRefreshAll={handleRefreshAll}
        isSaving={createDashboard.isPending || updateDashboard.isPending}
        hasChanges={hasChanges}
        isViewingList={isViewingList}
      />

      {isViewingList ? (
        <div className="flex-1 mt-4 overflow-auto">
          <DashboardList
            dashboards={(listDashboards.data?.data as DashboardListItemOut[]) || []}
            isLoading={listDashboards.isPending}
            onSelect={handleSelectDashboard}
            onDelete={handleDeleteDashboard}
          />
        </div>
      ) : (
        <div className="flex gap-4 flex-1 min-h-0 mt-4">
          {/* Left Panel - Palette */}
          <div className="w-48 shrink-0 space-y-4 overflow-y-auto">
            <WidgetPalette onAddWidget={handleAddWidget} />
          </div>

          {/* Center - Canvas */}
          <div className="flex-1 min-w-0 overflow-auto">
            <BuilderCanvas
              widgets={widgets}
              widgetData={widgetData}
              loadingWidgets={loadingWidgets}
              selectedWidgetId={selectedWidgetId}
              onWidgetSelect={setSelectedWidgetId}
              onLayoutChange={handleLayoutChange}
              onWidgetRemove={handleWidgetRemove}
              containerWidth={containerWidth}
            />
          </div>

          {/* Right Panel - Configuration */}
          <div className="w-72 shrink-0 overflow-y-auto">
            <WidgetConfigPanel
              widget={selectedWidget}
              onWidgetUpdate={handleWidgetUpdate}
              onRefreshData={handleRefreshData}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function DashboardBuilderPage() {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          onReset={reset}
          fallbackRender={({ resetErrorBoundary }) => (
            <Card className="border-destructive/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-5 w-5" />
                  Failed to Load Dashboard Builder
                </CardTitle>
                <CardDescription>
                  There was an error loading the dashboard builder. Please check
                  your connection and try again.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Button variant="outline" onClick={resetErrorBoundary}>
                  Try Again
                </Button>
              </CardContent>
            </Card>
          )}
        >
          <DashboardBuilderContent />
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
