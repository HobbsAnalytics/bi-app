import { useState, useCallback } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";
import { FileSpreadsheet, AlertCircle } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CatalogSelector } from "@/components/report-builder/catalog-selector";
import { ColumnSelector } from "@/components/report-builder/column-selector";
import { FilterBuilder } from "@/components/report-builder/filter-builder";
import { ReportToolbar } from "@/components/report-builder/report-toolbar";
import { ReportResultsTable } from "@/components/report-builder/report-results-table";
import {
  useExecuteReport,
  type ReportResultOut,
  type ReportFilterIn,
} from "@/lib/api";

export const Route = createFileRoute("/_sidebar/reports")({
  component: () => <ReportsPage />,
});

function ReportBuilderContent() {
  // Catalog/Schema/Table selection
  const [catalog, setCatalog] = useState<string | null>(null);
  const [schema, setSchema] = useState<string | null>(null);
  const [table, setTable] = useState<string | null>(null);
  const [tableFullName, setTableFullName] = useState<string | null>(null);

  // Column selection
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);

  // Filters
  const [filters, setFilters] = useState<ReportFilterIn[]>([]);

  // Sorting
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"ASC" | "DESC">("ASC");

  // Pagination
  const [page, setPage] = useState(0);
  const pageSize = 100;

  // Results
  const [result, setResult] = useState<ReportResultOut | null>(null);

  const executeReportMutation = useExecuteReport();

  const handleTableChange = useCallback(
    (tableName: string | null, fullName: string | null) => {
      setTable(tableName);
      setTableFullName(fullName);
      // Reset selections when table changes
      setSelectedColumns([]);
      setFilters([]);
      setSortBy(null);
      setResult(null);
      setPage(0);
    },
    []
  );

  const handleSort = useCallback(
    (columnName: string) => {
      if (sortBy === columnName) {
        // Toggle direction
        setSortDirection((d) => (d === "ASC" ? "DESC" : "ASC"));
      } else {
        setSortBy(columnName);
        setSortDirection("ASC");
      }
      // Re-run query with new sort
      if (tableFullName && selectedColumns.length > 0) {
        runReport(columnName, sortBy === columnName && sortDirection === "ASC" ? "DESC" : "ASC");
      }
    },
    [sortBy, sortDirection, tableFullName, selectedColumns]
  );

  const runReport = useCallback(
    (newSortBy?: string, newSortDirection?: "ASC" | "DESC") => {
      if (!tableFullName || selectedColumns.length === 0) return;

      const effectiveSortBy = newSortBy !== undefined ? newSortBy : sortBy;
      const effectiveSortDirection = newSortDirection !== undefined ? newSortDirection : sortDirection;

      executeReportMutation.mutate(
        {
          params: {},
          data: {
            table_full_name: tableFullName,
            columns: selectedColumns,
            filters: filters.length > 0 ? filters : undefined,
            sort_by: effectiveSortBy,
            sort_direction: effectiveSortDirection,
            limit: pageSize,
            offset: page * pageSize,
          },
        },
        {
          onSuccess: (response) => {
            setResult(response.data);
            if (newSortBy !== undefined) {
              setSortBy(newSortBy);
            }
            if (newSortDirection !== undefined) {
              setSortDirection(newSortDirection);
            }
          },
        }
      );
    },
    [tableFullName, selectedColumns, filters, sortBy, sortDirection, page, executeReportMutation]
  );

  const handleRunReport = useCallback(() => {
    setPage(0);
    runReport();
  }, [runReport]);

  const handlePageChange = useCallback(
    (newPage: number) => {
      setPage(newPage);
      if (!tableFullName || selectedColumns.length === 0) return;

      executeReportMutation.mutate(
        {
          params: {},
          data: {
            table_full_name: tableFullName,
            columns: selectedColumns,
            filters: filters.length > 0 ? filters : undefined,
            sort_by: sortBy,
            sort_direction: sortDirection,
            limit: pageSize,
            offset: newPage * pageSize,
          },
        },
        {
          onSuccess: (response) => {
            setResult(response.data);
          },
        }
      );
    },
    [tableFullName, selectedColumns, filters, sortBy, sortDirection, executeReportMutation]
  );

  const canRun = tableFullName !== null && selectedColumns.length > 0;

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex items-center gap-2 mb-4">
        <FileSpreadsheet className="h-6 w-6" />
        <h1 className="text-2xl font-bold">Report Builder</h1>
      </div>

      <div className="flex gap-4 flex-1 min-h-0">
        {/* Left Panel - Configuration */}
        <div className="w-80 shrink-0 space-y-4 overflow-y-auto">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Data Source</CardTitle>
              <CardDescription>
                Select a catalog, schema, and table
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CatalogSelector
                catalog={catalog}
                schema={schema}
                table={table}
                onCatalogChange={setCatalog}
                onSchemaChange={setSchema}
                onTableChange={handleTableChange}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Columns</CardTitle>
              <CardDescription>
                Select columns to include in your report
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ColumnSelector
                tableFullName={tableFullName}
                selectedColumns={selectedColumns}
                onColumnsChange={setSelectedColumns}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Filters</CardTitle>
              <CardDescription>
                Add conditions to filter your data
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FilterBuilder
                columns={selectedColumns}
                filters={filters}
                onFiltersChange={setFilters}
              />
            </CardContent>
          </Card>
        </div>

        {/* Right Panel - Results */}
        <Card className="flex-1 flex flex-col min-w-0">
          <CardContent className="flex-1 flex flex-col p-4">
            <ReportToolbar
              canRun={canRun}
              isRunning={executeReportMutation.isPending}
              onRun={handleRunReport}
              page={page}
              pageSize={pageSize}
              totalCount={result?.total_count ?? null}
              onPageChange={handlePageChange}
            />

            <div className="flex-1 mt-4 min-h-0">
              <ReportResultsTable
                result={result}
                sortBy={sortBy}
                sortDirection={sortDirection}
                onSort={handleSort}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ReportsPage() {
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
                  Failed to Load Report Builder
                </CardTitle>
                <CardDescription>
                  There was an error loading the report builder. Please check
                  your connection and try again.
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
          <ReportBuilderContent />
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
