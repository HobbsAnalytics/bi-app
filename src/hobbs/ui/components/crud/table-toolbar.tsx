import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Trash2,
  RotateCcw,
  Save,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";

interface TableToolbarProps {
  pendingChangesCount: number;
  selectedRowsCount: number;
  onAddRow: () => void;
  onDeleteSelected: () => void;
  onClearChanges: () => void;
  onApplyChanges: () => void;
  onRefresh: () => void;
  isApplying: boolean;
  // Pagination
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
}

export function TableToolbar({
  pendingChangesCount,
  selectedRowsCount,
  onAddRow,
  onDeleteSelected,
  onClearChanges,
  onApplyChanges,
  onRefresh,
  isApplying,
  page,
  pageSize,
  totalCount,
  onPageChange,
}: TableToolbarProps) {
  const totalPages = Math.ceil(totalCount / pageSize);
  const startRow = page * pageSize + 1;
  const endRow = Math.min((page + 1) * pageSize, totalCount);

  return (
    <div className="flex items-center justify-between gap-2 p-2 border-b bg-muted/30">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" onClick={onAddRow}>
          <Plus className="h-4 w-4 mr-1" />
          Add Row
        </Button>

        <Button
          size="sm"
          variant="outline"
          onClick={onDeleteSelected}
          disabled={selectedRowsCount === 0}
        >
          <Trash2 className="h-4 w-4 mr-1" />
          Delete ({selectedRowsCount})
        </Button>

        <div className="w-px h-6 bg-border mx-1" />

        <Button
          size="sm"
          variant="outline"
          onClick={onClearChanges}
          disabled={pendingChangesCount === 0}
        >
          <RotateCcw className="h-4 w-4 mr-1" />
          Clear Changes
        </Button>

        <Button
          size="sm"
          variant="default"
          onClick={onApplyChanges}
          disabled={pendingChangesCount === 0 || isApplying}
        >
          {isApplying ? (
            <Loader2 className="h-4 w-4 mr-1 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-1" />
          )}
          Apply Changes
          {pendingChangesCount > 0 && (
            <Badge variant="secondary" className="ml-1">
              {pendingChangesCount}
            </Badge>
          )}
        </Button>

        <Button size="sm" variant="ghost" onClick={onRefresh}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span>
          {totalCount > 0 ? `${startRow}-${endRow} of ${totalCount}` : "No rows"}
        </span>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 0}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span>
          Page {page + 1} of {Math.max(1, totalPages)}
        </span>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages - 1}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
