import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Terminal, Play, Loader2, Download, AlertCircle } from "lucide-react";
import {
  useListStoredProcsSuspense,
  useExecuteStoredProc,
  type StoredProcSpec,
  type StoredProcResultOut,
} from "@/lib/api";
import selector from "@/lib/selector";

export const Route = createFileRoute("/_sidebar/stored-proc")({
  component: () => (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          onReset={reset}
          fallbackRender={({ resetErrorBoundary }) => (
            <Card className="border-destructive/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-5 w-5" />
                  Failed to Load
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Button variant="outline" onClick={resetErrorBoundary}>
                  Try Again
                </Button>
              </CardContent>
            </Card>
          )}
        >
          <Suspense
            fallback={
              <div className="space-y-4">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-48 w-full" />
              </div>
            }
          >
            <StoredProcPage />
          </Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  ),
});

function exportToCsv(result: StoredProcResultOut, filename: string) {
  const escape = (val: string | null) => {
    if (val == null) return "";
    const s = String(val);
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const header = result.columns.map(escape).join(",");
  const rows = result.rows.map((row) => row.map(escape).join(","));
  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, `${filename}.csv`);
}

function exportToExcel(result: StoredProcResultOut, filename: string) {
  // Build a simple XML spreadsheet (opens natively in Excel)
  const escXml = (val: string | null) => {
    if (val == null) return "";
    return String(val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  };
  const headerCells = result.columns
    .map((c) => `<Cell><Data ss:Type="String">${escXml(c)}</Data></Cell>`)
    .join("");
  const dataRows = result.rows
    .map((row) => {
      const cells = row
        .map((val, i) => {
          const num = Number(val);
          const isNum = val != null && val !== "" && !isNaN(num);
          const type = isNum ? "Number" : "String";
          return `<Cell><Data ss:Type="${type}">${escXml(val)}</Data></Cell>`;
        })
        .join("");
      return `<Row>${cells}</Row>`;
    })
    .join("\n");
  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Results">
    <Table>
      <Row ss:StyleID="Header">${headerCells}</Row>
      ${dataRows}
    </Table>
  </Worksheet>
  <Styles><Style ss:ID="Header"><Font ss:Bold="1"/></Style></Styles>
</Workbook>`;
  const blob = new Blob([xml], { type: "application/vnd.ms-excel" });
  downloadBlob(blob, `${filename}.xls`);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function StoredProcPage() {
  const { data: procs } = useListStoredProcsSuspense(selector());
  const [selectedProcId, setSelectedProcId] = useState<string>(
    procs[0]?.id ?? ""
  );
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<StoredProcResultOut | null>(null);

  const selectedProc = procs.find((p) => p.id === selectedProcId);

  // Reset params when proc changes
  useEffect(() => {
    if (selectedProc) {
      const defaults: Record<string, string> = {};
      for (const p of selectedProc.params) {
        defaults[p.name] = p.default ?? "";
      }
      setParamValues(defaults);
      setResult(null);
    }
  }, [selectedProcId]);

  const mutation = useExecuteStoredProc({
    mutation: {
      onSuccess: (res) => setResult(res.data),
    },
  });

  const handleExecute = () => {
    if (!selectedProc) return;
    const params: Record<string, string | null> = {};
    for (const p of selectedProc.params) {
      const val = paramValues[p.name];
      params[p.name] = val || null;
    }
    mutation.mutate({ data: { proc_id: selectedProc.id, params } });
  };

  const exportFilename = selectedProc
    ? selectedProc.id + "_" + new Date().toISOString().slice(0, 10)
    : "export";

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] gap-4">
      <div className="flex items-center gap-2">
        <Terminal className="h-6 w-6" />
        <h1 className="text-2xl font-bold">Stored Procedures</h1>
      </div>

      {/* Proc Picker */}
      <Card className="border-primary/20">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-2">
              <CardTitle className="text-lg">Select Report</CardTitle>
              <Select value={selectedProcId} onValueChange={setSelectedProcId}>
                <SelectTrigger className="w-full max-w-sm">
                  <SelectValue placeholder="Choose a stored procedure" />
                </SelectTrigger>
                <SelectContent>
                  {procs.map((proc) => (
                    <SelectItem key={proc.id} value={proc.id}>
                      {proc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {selectedProc && (
            <CardDescription className="mt-2">
              {selectedProc.description}
              <span className="block mt-1 text-xs font-mono opacity-60">
                {selectedProc.function_name}
              </span>
            </CardDescription>
          )}
        </CardHeader>

        {/* Dynamic Parameters */}
        {selectedProc && (
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {selectedProc.params.map((param) => (
                <div key={param.name} className="space-y-2">
                  <Label htmlFor={param.name}>{param.label}</Label>
                  {param.type === "select" ? (
                    <Select
                      value={paramValues[param.name] ?? ""}
                      onValueChange={(v) =>
                        setParamValues((prev) => ({
                          ...prev,
                          [param.name]: v === "__all__" ? "" : v,
                        }))
                      }
                    >
                      <SelectTrigger id={param.name}>
                        <SelectValue
                          placeholder={param.placeholder ?? "Select..."}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__all__">
                          {param.placeholder ?? "All"}
                        </SelectItem>
                        {param.options?.map((opt) => (
                          <SelectItem key={opt} value={opt}>
                            {opt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      id={param.name}
                      type={param.type === "number" ? "number" : param.type}
                      value={paramValues[param.name] ?? ""}
                      placeholder={param.placeholder}
                      onChange={(e) =>
                        setParamValues((prev) => ({
                          ...prev,
                          [param.name]: e.target.value,
                        }))
                      }
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-3">
              <Button onClick={handleExecute} disabled={mutation.isPending}>
                {mutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Play className="h-4 w-4 mr-2" />
                )}
                Execute
              </Button>

              {result && result.row_count > 0 && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportToCsv(result, exportFilename)}
                  >
                    <Download className="h-4 w-4 mr-1" />
                    CSV
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportToExcel(result, exportFilename)}
                  >
                    <Download className="h-4 w-4 mr-1" />
                    Excel
                  </Button>
                </>
              )}

              {result && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Badge variant="secondary">{result.row_count} rows</Badge>
                  <span>{result.execution_time_ms.toFixed(0)}ms</span>
                </div>
              )}

              {mutation.isError && (
                <span className="text-sm text-destructive">
                  {mutation.error?.message || "Execution failed"}
                </span>
              )}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Results Table */}
      {result && result.rows.length > 0 && (
        <Card className="flex-1 border-primary/20 overflow-hidden">
          <CardContent className="p-0 h-full">
            <ScrollArea className="h-full">
              <Table>
                <TableHeader>
                  <TableRow>
                    {result.columns.map((col) => (
                      <TableHead key={col} className="whitespace-nowrap">
                        {col.replace(/_/g, " ")}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.rows.map((row, i) => (
                    <TableRow key={i}>
                      {row.map((cell, j) => {
                        const colName = result.columns[j];
                        const isRevenue =
                          colName.includes("revenue") ||
                          colName.includes("value") ||
                          colName.includes("balance") ||
                          colName.includes("price") ||
                          colName.includes("cost");
                        const isPct = colName.includes("pct") || colName.includes("percent");
                        let display = cell ?? "";
                        if (isRevenue && cell)
                          display = `$${Number(cell).toLocaleString()}`;
                        else if (isPct && cell) display = `${cell}%`;
                        return (
                          <TableCell key={j} className="whitespace-nowrap">
                            {display}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {result && result.rows.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex items-center justify-center py-12 text-muted-foreground">
            No results found. Try adjusting your parameters.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
