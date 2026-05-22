import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Suspense } from "react";
import { QueryErrorResetBoundary, useQueryClient } from "@tanstack/react-query";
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
import { AlertCircle, Table2 } from "lucide-react";
import { OrdersTable } from "@/components/crud/orders-table";
import { useGetCrudOrdersSuspense } from "@/lib/api";
import selector from "@/lib/selector";

export const Route = createFileRoute("/_sidebar/orders")({
  component: () => <OrdersPage />,
});

function TableSkeleton() {
  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex items-center gap-2 mb-4">
        <Skeleton className="h-6 w-6" />
        <Skeleton className="h-8 w-48" />
      </div>
      <Card className="flex-1 border-primary/20">
        <CardContent className="p-4">
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function OrdersContent() {
  const [page, setPage] = useState(0);
  const queryClient = useQueryClient();

  const { data } = useGetCrudOrdersSuspense({
    params: {
      page,
      page_size: 100,
    },
    ...selector(),
  });

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/crud/orders"] });
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex items-center gap-2 mb-4">
        <Table2 className="h-6 w-6" />
        <h1 className="text-2xl font-bold">Orders CRUD</h1>
      </div>
      <Card className="flex-1 border-primary/20 overflow-hidden">
        <CardContent className="p-0 h-full">
          <OrdersTable
            data={data}
            page={page}
            onPageChange={setPage}
            onRefresh={handleRefresh}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function OrdersPage() {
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
                  Failed to Load Orders
                </CardTitle>
                <CardDescription>
                  There was an error loading the orders data. Make sure the
                  backend is running and the CRUD table is configured correctly.
                  You may need to create the writable table first.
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
          <Suspense fallback={<TableSkeleton />}>
            <OrdersContent />
          </Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
