import { useState, useCallback, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { EditableCell } from "./editable-cell";
import { TableToolbar } from "./table-toolbar";
import { applyCrudOrdersChanges } from "@/lib/api";
import type { CrudRowsOut, CrudColumnOut, CrudChangeIn } from "@/lib/api";

interface CrudChange {
  type: "insert" | "update" | "delete";
  row: Record<string, unknown>;
  original?: Record<string, unknown>;
  _rowId: string; // Internal tracking ID
}

interface OrdersTableProps {
  data: CrudRowsOut;
  page: number;
  onPageChange: (page: number) => void;
  onRefresh: () => void;
}

// Primary key column
const PK_COL = "o_orderkey";

export function OrdersTable({
  data,
  page,
  onPageChange,
  onRefresh,
}: OrdersTableProps) {
  const queryClient = useQueryClient();

  // Local state for rows (includes pending changes)
  const [localRows, setLocalRows] = useState<Record<string, unknown>[]>(() =>
    data.rows.map((row, idx) => ({ ...row, _rowId: `row_${idx}` }))
  );

  // Track pending changes
  const [pendingChanges, setPendingChanges] = useState<CrudChange[]>([]);

  // Track selected rows
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());

  // Track original row values for change detection
  const [originalRows] = useState<Map<string, Record<string, unknown>>>(() => {
    const map = new Map();
    data.rows.forEach((row, idx) => {
      map.set(`row_${idx}`, { ...row });
    });
    return map;
  });

  // Counter for new rows
  const [newRowCounter, setNewRowCounter] = useState(0);

  // Apply changes mutation
  const applyMutation = useMutation({
    mutationFn: async (changes: CrudChangeIn[]) => {
      const result = await applyCrudOrdersChanges(undefined, { changes });
      return result.data;
    },
    onSuccess: (result) => {
      if (result.success) {
        // Clear pending changes and refresh data
        setPendingChanges([]);
        setSelectedRowIds(new Set());
        queryClient.invalidateQueries({ queryKey: ["getCrudOrders"] });
        onRefresh();
      } else {
        console.error("Apply changes errors:", result.errors);
      }
    },
  });

  // Handle cell value change
  const handleCellChange = useCallback(
    (rowId: string, column: string, newValue: string | number | null) => {
      setLocalRows((prev) =>
        prev.map((row) => {
          if (row._rowId !== rowId) return row;
          return { ...row, [column]: newValue };
        })
      );

      setPendingChanges((prev) => {
        const existingIdx = prev.findIndex((c) => c._rowId === rowId);
        const isNewRow = rowId.startsWith("new_");
        const original = originalRows.get(rowId);

        // Get current row data
        const currentRow = localRows.find((r) => r._rowId === rowId);
        const updatedRow = { ...currentRow, [column]: newValue };
        // Remove internal _rowId from the data we send to backend
        const { _rowId: _, ...rowData } = updatedRow;

        if (isNewRow) {
          // For new rows, always keep as insert
          if (existingIdx >= 0) {
            const updated = [...prev];
            updated[existingIdx] = {
              ...prev[existingIdx],
              row: rowData,
            };
            return updated;
          }
          return [
            ...prev,
            {
              type: "insert" as const,
              row: rowData,
              _rowId: rowId,
            },
          ];
        }

        // For existing rows
        if (existingIdx >= 0) {
          const updated = [...prev];
          updated[existingIdx] = {
            ...prev[existingIdx],
            row: rowData,
          };
          return updated;
        }

        // New change for existing row
        return [
          ...prev,
          {
            type: "update" as const,
            row: rowData,
            original: original ? { ...original } : undefined,
            _rowId: rowId,
          },
        ];
      });
    },
    [localRows, originalRows]
  );

  // Add new row
  const handleAddRow = useCallback(() => {
    const newRowId = `new_${newRowCounter}`;
    setNewRowCounter((c) => c + 1);

    // Create empty row with default values
    const newRow: Record<string, unknown> = { _rowId: newRowId };
    data.columns.forEach((col) => {
      newRow[col.name] = null;
    });

    setLocalRows((prev) => [newRow, ...prev]);

    // Add insert change
    const { _rowId: _, ...rowData } = newRow;
    setPendingChanges((prev) => [
      ...prev,
      {
        type: "insert" as const,
        row: rowData,
        _rowId: newRowId,
      },
    ]);
  }, [data.columns, newRowCounter]);

  // Delete selected rows
  const handleDeleteSelected = useCallback(() => {
    const toDelete = Array.from(selectedRowIds);

    // Remove from local rows
    setLocalRows((prev) => prev.filter((row) => !selectedRowIds.has(row._rowId as string)));

    // Update pending changes
    setPendingChanges((prev) => {
      // Remove any pending changes for deleted rows
      let updated = prev.filter((c) => !selectedRowIds.has(c._rowId));

      // Add delete changes for existing rows (not new ones)
      toDelete.forEach((rowId) => {
        if (!rowId.startsWith("new_")) {
          const original = originalRows.get(rowId);
          if (original) {
            updated.push({
              type: "delete" as const,
              row: { ...original },
              original: { ...original },
              _rowId: rowId,
            });
          }
        }
      });

      return updated;
    });

    setSelectedRowIds(new Set());
  }, [selectedRowIds, originalRows]);

  // Clear all changes
  const handleClearChanges = useCallback(() => {
    // Reset to original data
    setLocalRows(data.rows.map((row, idx) => ({ ...row, _rowId: `row_${idx}` })));
    setPendingChanges([]);
    setSelectedRowIds(new Set());
  }, [data.rows]);

  // Apply changes
  const handleApplyChanges = useCallback(() => {
    const changes: CrudChangeIn[] = pendingChanges.map((c) => ({
      type: c.type,
      row: c.row,
      original: c.original,
    }));
    applyMutation.mutate(changes);
  }, [pendingChanges, applyMutation]);

  // Row selection
  const handleRowSelect = useCallback((rowId: string, selected: boolean) => {
    setSelectedRowIds((prev) => {
      const next = new Set(prev);
      if (selected) {
        next.add(rowId);
      } else {
        next.delete(rowId);
      }
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(
    (selected: boolean) => {
      if (selected) {
        setSelectedRowIds(new Set(localRows.map((r) => r._rowId as string)));
      } else {
        setSelectedRowIds(new Set());
      }
    },
    [localRows]
  );

  // Check if a cell has been modified
  const isCellModified = useCallback(
    (rowId: string, column: string) => {
      const change = pendingChanges.find((c) => c._rowId === rowId);
      if (!change) return false;
      if (change.type === "insert") return true;
      if (!change.original) return false;
      return change.row[column] !== change.original[column];
    },
    [pendingChanges]
  );

  // Memoize row change status
  const rowChangeStatus = useMemo(() => {
    const status = new Map<string, "insert" | "update" | "delete">();
    pendingChanges.forEach((c) => {
      status.set(c._rowId, c.type);
    });
    return status;
  }, [pendingChanges]);

  const allSelected = localRows.length > 0 && selectedRowIds.size === localRows.length;
  const someSelected = selectedRowIds.size > 0 && selectedRowIds.size < localRows.length;

  return (
    <div className="flex flex-col h-full border rounded-lg overflow-hidden">
      <TableToolbar
        pendingChangesCount={pendingChanges.length}
        selectedRowsCount={selectedRowIds.size}
        onAddRow={handleAddRow}
        onDeleteSelected={handleDeleteSelected}
        onClearChanges={handleClearChanges}
        onApplyChanges={handleApplyChanges}
        onRefresh={onRefresh}
        isApplying={applyMutation.isPending}
        page={page}
        pageSize={data.page_size}
        totalCount={data.total_count}
        onPageChange={onPageChange}
      />

      <ScrollArea className="flex-1">
        <Table>
          <TableHeader className="sticky top-0 bg-background z-10">
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={handleSelectAll}
                  aria-label="Select all"
                  className={someSelected ? "opacity-50" : undefined}
                />
              </TableHead>
              {data.columns.map((col: CrudColumnOut) => (
                <TableHead
                  key={col.name}
                  className="whitespace-nowrap"
                >
                  {col.name}
                  {col.is_primary_key && (
                    <span className="ml-1 text-xs text-muted-foreground">(PK)</span>
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {localRows.map((row) => {
              const rowId = row._rowId as string;
              const isSelected = selectedRowIds.has(rowId);
              const changeStatus = rowChangeStatus.get(rowId);
              const isNewRow = rowId.startsWith("new_");

              return (
                <TableRow
                  key={rowId}
                  className={
                    changeStatus === "insert"
                      ? "bg-green-50 dark:bg-green-950/20"
                      : changeStatus === "update"
                        ? "bg-yellow-50 dark:bg-yellow-950/20"
                        : undefined
                  }
                >
                  <TableCell className="w-10">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={(checked) =>
                        handleRowSelect(rowId, checked === true)
                      }
                      aria-label={`Select row ${rowId}`}
                    />
                  </TableCell>
                  {data.columns.map((col: CrudColumnOut) => {
                    // Primary key is not editable for existing rows
                    const isEditable = col.name !== PK_COL || isNewRow;

                    return (
                      <TableCell key={col.name} className="p-0">
                        <EditableCell
                          value={row[col.name] as string | number | null}
                          columnType={col.type}
                          isEditable={isEditable}
                          onChange={(newValue) =>
                            handleCellChange(rowId, col.name, newValue)
                          }
                          isModified={isCellModified(rowId, col.name)}
                        />
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
            {localRows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={data.columns.length + 1}
                  className="text-center text-muted-foreground py-8"
                >
                  No data available. Click "Add Row" to create a new record.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ScrollArea>
    </div>
  );
}
