import { createFileRoute, Link } from "@tanstack/react-router";
import { Suspense } from "react";
import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, PieChart } from "lucide-react";
import { DatabricksDashboard } from "@/components/embed/databricks-dashboard";

export const Route = createFileRoute("/_sidebar/analytics")({
  component: () => <AnalyticsPage />,
});

function DashboardSkeleton() {
  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex items-center gap-2 mb-4">
        <Skeleton className="h-6 w-6" />
        <Skeleton className="h-8 w-48" />
      </div>
      <Card className="flex-1 border-primary/20">
        <CardContent className="p-0 h-full">
          <Skeleton className="w-full h-full rounded-lg" />
        </CardContent>
      </Card>
    </div>
  );
}

function AnalyticsPage() {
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
                  Failed to Load Dashboard
                </CardTitle>
                <CardDescription>
                  There was an error loading the embedded dashboard. Make sure
                  the backend is running and the dashboard is configured correctly.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Button variant="outline" onClick={resetErrorBoundary}>
                  Try Again
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/">Go Home</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        >
          <Suspense fallback={<DashboardSkeleton />}>
            <div className="flex flex-col h-[calc(100vh-8rem)]">
              <div className="flex items-center gap-2 mb-4">
                <PieChart className="h-6 w-6" />
                <h1 className="text-2xl font-bold">Analytics Dashboard</h1>
              </div>
              <Card className="flex-1 border-primary/20 overflow-hidden">
                <CardContent className="p-0 h-full">
                  <DatabricksDashboard />
                </CardContent>
              </Card>
            </div>
          </Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
