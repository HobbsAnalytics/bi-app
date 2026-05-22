import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { WidgetConfig, WidgetData } from "../types";

interface TableWidgetProps {
  widget: WidgetConfig;
  data?: WidgetData | null;
  isLoading?: boolean;
}

export function TableWidget({ widget, data, isLoading }: TableWidgetProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        Loading...
      </div>
    );
  }

  if (!data || !data.rows.length) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        {widget.data_source?.table_full_name
          ? "No data available"
          : "Configure data source"}
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <Table>
        <TableHeader>
          <TableRow>
            {data.columns.map((col) => (
              <TableHead key={col.name} className="whitespace-nowrap">
                {col.name}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.rows.map((row, rowIdx) => (
            <TableRow key={rowIdx}>
              {row.map((cell, cellIdx) => (
                <TableCell key={cellIdx} className="whitespace-nowrap">
                  {cell !== null && cell !== undefined ? String(cell) : ""}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ScrollArea>
  );
}
