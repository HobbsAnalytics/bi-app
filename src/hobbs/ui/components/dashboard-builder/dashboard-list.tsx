import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Trash2, LayoutGrid, Sparkles } from "lucide-react";
import type { DashboardListItemOut } from "@/lib/api";

interface DashboardListProps {
  dashboards: DashboardListItemOut[];
  isLoading: boolean;
  onSelect: (dashboardId: string) => void;
  onDelete: (dashboardId: string) => void;
}

export function DashboardList({
  dashboards,
  isLoading,
  onSelect,
  onDelete,
}: DashboardListProps) {
  const templates = dashboards.filter((d) => d.is_template);
  const userDashboards = dashboards.filter((d) => !d.is_template);
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-4 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const renderCard = (dashboard: DashboardListItemOut) => (
    <Card
      key={dashboard.id}
      className={`cursor-pointer hover:shadow-md transition-shadow ${
        dashboard.is_template ? "border-primary/30 bg-primary/5" : ""
      }`}
      onClick={() => onSelect(dashboard.id)}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <CardTitle className="text-base truncate">
                {dashboard.name}
              </CardTitle>
              {dashboard.is_template && (
                <Badge variant="secondary" className="shrink-0 text-[10px] uppercase tracking-wide">
                  <Sparkles className="h-3 w-3 mr-1" />
                  Template
                </Badge>
              )}
            </div>
            <CardDescription className="truncate">
              {dashboard.description ||
                `${dashboard.widget_count} widget${dashboard.widget_count !== 1 ? "s" : ""}`}
            </CardDescription>
          </div>
          {!dashboard.is_template && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(dashboard.id);
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="pb-3">
        <p className="text-xs text-muted-foreground">
          {dashboard.is_template
            ? `${dashboard.widget_count} widget${dashboard.widget_count !== 1 ? "s" : ""} · Opens as a copy`
            : `Updated: ${new Date(dashboard.updated_at).toLocaleDateString()}`}
        </p>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {templates.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Starter Templates
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map(renderCard)}
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center gap-2 mb-3">
          <LayoutGrid className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Your Dashboards
          </h2>
        </div>
        {userDashboards.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground border border-dashed rounded-lg">
            <LayoutGrid className="h-12 w-12 mb-4" />
            <p className="text-lg mb-2">No dashboards yet</p>
            <p className="text-sm">Start from a template above or create a new dashboard</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {userDashboards.map(renderCard)}
          </div>
        )}
      </div>
    </div>
  );
}
