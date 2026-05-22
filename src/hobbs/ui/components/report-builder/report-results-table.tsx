import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import type { ReportResultOut } from "@/lib/api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ReportResultsTableProps {
  result: ReportResultOut | null;
  sortBy: string | null;
  sortDirection: "ASC" | "DESC";
  onSort: (column: string) => void;
}

export function ReportResultsTable({
  result,
  sortBy,
  sortDirection,
  onSort,
}: ReportResultsTableProps) {
  if (!result) {
    return (
      <div className="rounded-md border p-8 text-center text-muted-foreground">
        <p>Run a report to see results</p>
      </div>
    );
  }

  const { columns, rows, total_count, page, execution_time_ms } = result;

  const getSortIcon = (columnName: string) => {
    if (sortBy !== columnName) {
      return <ArrowUpDown className="h-4 w-4" />;
    }
    return sortDirection === "ASC" ? (
      <ArrowUp className="h-4 w-4" />
    ) : (
      <ArrowDown className="h-4 w-4" />
    );
  };

  const handleHeaderClick = (columnName: string) => {
    onSort(columnName);
  };

  const formatCellValue = (value: unknown): string => {
    if (value === null || value === undefined) {
      return "";
    }
    if (typeof value === "object") {
      return JSON.stringify(value);
    }
    return String(value);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span>
            Showing {rows.length} of {total_count.toLocaleString()} rows
          </span>
          {page > 0 && (
            <Badge variant="outline">Page {page + 1}</Badge>
          )}
        </div>
        <span>Query time: {execution_time_ms.toFixed(0)}ms</span>
      </div>

      <ScrollArea className="h-[500px] rounded-md border">
        <Table>
          <TableHeader className="sticky top-0 bg-background z-10">
            <TableRow>
              {columns.map((col) => (
                <TableHead key={col.name} className="whitespace-nowrap">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 -ml-3 font-medium"
                    onClick={() => handleHeaderClick(col.name)}
                  >
                    {col.name}
                    <span className="ml-2">{getSortIcon(col.name)}</span>
                  </Button>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, rowIndex) => (
              <TableRow key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <TableCell
                    key={cellIndex}
                    className="max-w-[300px] truncate"
                    title={formatCellValue(cell)}
                  >
                    {formatCellValue(cell)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="text-center text-muted-foreground py-8"
                >
                  No data found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ScrollArea>
    </div>
  );
}
