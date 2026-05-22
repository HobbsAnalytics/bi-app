import { Plus, X } from "lucide-react";
import type { ReportFilterIn } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface FilterBuilderProps {
  columns: string[];
  filters: ReportFilterIn[];
  onFiltersChange: (filters: ReportFilterIn[]) => void;
}

const OPERATORS = [
  { value: "=", label: "equals" },
  { value: "!=", label: "not equals" },
  { value: ">", label: "greater than" },
  { value: "<", label: "less than" },
  { value: ">=", label: "greater or equal" },
  { value: "<=", label: "less or equal" },
  { value: "LIKE", label: "contains" },
  { value: "IS NULL", label: "is null" },
  { value: "IS NOT NULL", label: "is not null" },
] as const;

type OperatorValue = (typeof OPERATORS)[number]["value"];

function FilterRow({
  filter,
  columns,
  onUpdate,
  onRemove,
}: {
  filter: ReportFilterIn;
  columns: string[];
  onUpdate: (filter: ReportFilterIn) => void;
  onRemove: () => void;
}) {
  const needsValue = !["IS NULL", "IS NOT NULL"].includes(filter.operator);

  return (
    <div className="flex items-center gap-2">
      <Select
        value={filter.column}
        onValueChange={(column) => onUpdate({ ...filter, column })}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Column" />
        </SelectTrigger>
        <SelectContent>
          {columns.map((col) => (
            <SelectItem key={col} value={col}>
              {col}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filter.operator}
        onValueChange={(operator) =>
          onUpdate({
            ...filter,
            operator: operator as OperatorValue,
            value: ["IS NULL", "IS NOT NULL"].includes(operator)
              ? null
              : filter.value,
          })
        }
      >
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="Operator" />
        </SelectTrigger>
        <SelectContent>
          {OPERATORS.map((op) => (
            <SelectItem key={op.value} value={op.value}>
              {op.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {needsValue && (
        <Input
          value={filter.value ?? ""}
          onChange={(e) => onUpdate({ ...filter, value: e.target.value || null })}
          placeholder="Value"
          className="flex-1"
        />
      )}

      <Button
        variant="ghost"
        size="icon"
        onClick={onRemove}
        className="shrink-0"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function FilterBuilder({
  columns,
  filters,
  onFiltersChange,
}: FilterBuilderProps) {
  const addFilter = () => {
    const defaultColumn = columns[0] ?? "";
    onFiltersChange([
      ...filters,
      { column: defaultColumn, operator: "=", value: null },
    ]);
  };

  const updateFilter = (index: number, filter: ReportFilterIn) => {
    const updated = [...filters];
    updated[index] = filter;
    onFiltersChange(updated);
  };

  const removeFilter = (index: number) => {
    onFiltersChange(filters.filter((_, i) => i !== index));
  };

  const clearFilters = () => {
    onFiltersChange([]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>Filters</Label>
        {filters.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear All
          </Button>
        )}
      </div>

      <div className="space-y-2">
        {filters.map((filter, index) => (
          <FilterRow
            key={index}
            filter={filter}
            columns={columns}
            onUpdate={(f) => updateFilter(index, f)}
            onRemove={() => removeFilter(index)}
          />
        ))}

        {filters.length === 0 && (
          <p className="text-sm text-muted-foreground py-2">
            No filters applied
          </p>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={addFilter}
          disabled={columns.length === 0}
          className="w-full"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Filter
        </Button>
      </div>
    </div>
  );
}
