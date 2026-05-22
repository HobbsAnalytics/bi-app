import { Suspense } from "react";
import { useGetTableColumns, type ColumnInfoOut } from "@/lib/api";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

interface ColumnSelectorProps {
  tableFullName: string | null;
  selectedColumns: string[];
  onColumnsChange: (columns: string[]) => void;
}

function ColumnList({
  tableFullName,
  selectedColumns,
  onColumnsChange,
}: {
  tableFullName: string;
  selectedColumns: string[];
  onColumnsChange: (columns: string[]) => void;
}) {
  const { data } = useGetTableColumns({
    params: { table_full_name: tableFullName },
  });
  const columns = data?.data?.columns ?? [];

  const handleToggle = (columnName: string, checked: boolean) => {
    if (checked) {
      onColumnsChange([...selectedColumns, columnName]);
    } else {
      onColumnsChange(selectedColumns.filter((c) => c !== columnName));
    }
  };

  const handleSelectAll = () => {
    onColumnsChange(columns.map((c) => c.name));
  };

  const handleDeselectAll = () => {
    onColumnsChange([]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Columns</span>
          <Badge variant="secondary">
            {selectedColumns.length} / {columns.length}
          </Badge>
        </div>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSelectAll}
            disabled={selectedColumns.length === columns.length}
          >
            Select All
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDeselectAll}
            disabled={selectedColumns.length === 0}
          >
            Clear
          </Button>
        </div>
      </div>

      <ScrollArea className="h-[300px] rounded-md border p-3">
        <div className="space-y-2">
          {columns.map((col) => (
            <ColumnItem
              key={col.name}
              column={col}
              checked={selectedColumns.includes(col.name)}
              onToggle={(checked) => handleToggle(col.name, checked)}
            />
          ))}
          {columns.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No columns available
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function ColumnItem({
  column,
  checked,
  onToggle,
}: {
  column: ColumnInfoOut;
  checked: boolean;
  onToggle: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center space-x-3 p-2 rounded-md hover:bg-muted/50">
      <Checkbox
        id={`col-${column.name}`}
        checked={checked}
        onCheckedChange={onToggle}
      />
      <Label
        htmlFor={`col-${column.name}`}
        className="flex-1 cursor-pointer flex items-center justify-between"
      >
        <span>{column.name}</span>
        <Badge variant="outline" className="font-mono text-xs">
          {column.type_text}
        </Badge>
      </Label>
    </div>
  );
}

function ColumnListSkeleton() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-8 w-32" />
      </div>
      <div className="rounded-md border p-3 space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center space-x-3 p-2">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ColumnSelector({
  tableFullName,
  selectedColumns,
  onColumnsChange,
}: ColumnSelectorProps) {
  if (!tableFullName) {
    return (
      <div className="rounded-md border p-6 text-center text-muted-foreground">
        <p className="text-sm">Select a table to view columns</p>
      </div>
    );
  }

  return (
    <Suspense fallback={<ColumnListSkeleton />}>
      <ColumnList
        tableFullName={tableFullName}
        selectedColumns={selectedColumns}
        onColumnsChange={onColumnsChange}
      />
    </Suspense>
  );
}
