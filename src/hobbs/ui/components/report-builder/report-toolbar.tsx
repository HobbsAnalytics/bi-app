import { Play, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ReportToolbarProps {
  canRun: boolean;
  isRunning: boolean;
  onRun: () => void;
  // Pagination
  page: number;
  pageSize: number;
  totalCount: number | null;
  onPageChange: (page: number) => void;
}

export function ReportToolbar({
  canRun,
  isRunning,
  onRun,
  page,
  pageSize,
  totalCount,
  onPageChange,
}: ReportToolbarProps) {
  const totalPages = totalCount !== null ? Math.ceil(totalCount / pageSize) : 0;
  const hasPrevPage = page > 0;
  const hasNextPage = totalCount !== null && page < totalPages - 1;

  return (
    <div className="flex items-center justify-between border-b pb-4">
      <div className="flex items-center gap-2">
        <Button onClick={onRun} disabled={!canRun || isRunning}>
          {isRunning ? (
            <>
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              Running...
            </>
          ) : (
            <>
              <Play className="h-4 w-4 mr-2" />
              Run Report
            </>
          )}
        </Button>
      </div>

      {totalCount !== null && totalCount > 0 && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            Page {page + 1} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => onPageChange(page - 1)}
            disabled={!hasPrevPage || isRunning}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => onPageChange(page + 1)}
            disabled={!hasNextPage || isRunning}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
