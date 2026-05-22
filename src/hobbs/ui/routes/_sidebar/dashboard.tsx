import { createFileRoute, Link } from "@tanstack/react-router";
import { Suspense } from "react";
import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";
import {
  useRevenueByShipmodeSuspense,
  useOrdersOverTimeSuspense,
  useDashboardSummarySuspense,
  useDiscountByReturnflagSuspense,
  useRevenueByStatusSuspense,
  useQuantityByShipinstructSuspense,
} from "@/lib/api";
import selector from "@/lib/selector";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertCircle,
  BarChart3,
  TrendingUp,
  Layers,
  PieChart,
  ArrowUpDown,
} from "lucide-react";
import { RevenueBarChart } from "@/components/charts/revenue-bar-chart";
import { OrdersLineChart } from "@/components/charts/orders-line-chart";
import { DiscountReturnFlagChart } from "@/components/charts/discount-returnflag-chart";
import { RevenueStatusPieChart } from "@/components/charts/revenue-status-pie-chart";
import { QuantityShipInstructChart } from "@/components/charts/quantity-shipinstruct-chart";
import { SummaryCards } from "@/components/dashboard/summary-cards";

export const Route = createFileRoute("/_sidebar/dashboard")({
  component: () => <Dashboard />,
});

function DashboardContent() {
  const { data: revenueData } = useRevenueByShipmodeSuspense(selector());
  const { data: ordersData } = useOrdersOverTimeSuspense(selector());
  const { data: summary } = useDashboardSummarySuspense(selector());
  const { data: discountData } = useDiscountByReturnflagSuspense(selector());
  const { data: statusData } = useRevenueByStatusSuspense(selector());
  const { data: quantityData } = useQuantityByShipinstructSuspense(selector());

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">TPC-H Lineitem Analytics</p>
      </div>

      <SummaryCards summary={summary} />

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Revenue by Ship Mode
            </CardTitle>
            <CardDescription>
              Total revenue breakdown by shipping method
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RevenueBarChart data={revenueData.data} />
          </CardContent>
        </Card>

        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Orders Over Time
            </CardTitle>
            <CardDescription>
              Monthly order volume and revenue trends
            </CardDescription>
          </CardHeader>
          <CardContent>
            <OrdersLineChart data={ordersData.data} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5" />
              Discount & Tax by Return Flag
            </CardTitle>
            <CardDescription>
              Average discount and tax rates by return status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DiscountReturnFlagChart data={discountData.data} />
          </CardContent>
        </Card>

        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Revenue by Order Status
            </CardTitle>
            <CardDescription>
              Revenue split between open and fulfilled orders
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RevenueStatusPieChart data={statusData.data} />
          </CardContent>
        </Card>

        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowUpDown className="h-5 w-5" />
              Quantity by Ship Instruction
            </CardTitle>
            <CardDescription>
              Total quantity and average price by shipping instruction
            </CardDescription>
          </CardHeader>
          <CardContent>
            <QuantityShipInstructChart data={quantityData.data} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-5 w-64 mt-2" />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="border-primary/20">
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {[1, 2].map((i) => (
          <Card key={i} className="border-primary/20">
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-[300px] w-full" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="border-primary/20">
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-[300px] w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Dashboard() {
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
                  There was an error loading dashboard data. Make sure the
                  backend is running and you have access to the
                  samples.tpch.lineitem table.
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
            <DashboardContent />
          </Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
