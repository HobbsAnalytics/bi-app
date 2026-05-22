import { Suspense } from "react";
import { useListCatalogs, useListSchemas, useListTables } from "@/lib/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";

interface CatalogSelectorProps {
  catalog: string | null;
  schema: string | null;
  table: string | null;
  onCatalogChange: (catalog: string | null) => void;
  onSchemaChange: (schema: string | null) => void;
  onTableChange: (table: string | null, fullName: string | null) => void;
}

function CatalogDropdown({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const { data } = useListCatalogs();
  const catalogs = data?.data ?? [];

  return (
    <Select
      value={value ?? ""}
      onValueChange={(v) => onChange(v || null)}
    >
      <SelectTrigger>
        <SelectValue placeholder="Select a catalog..." />
      </SelectTrigger>
      <SelectContent>
        {catalogs.map((cat) => (
          <SelectItem key={cat.name} value={cat.name}>
            {cat.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function SchemaDropdown({
  catalog,
  value,
  onChange,
}: {
  catalog: string;
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const { data } = useListSchemas({
    params: { catalog_name: catalog },
  });
  const schemas = data?.data ?? [];

  return (
    <Select
      value={value ?? ""}
      onValueChange={(v) => onChange(v || null)}
    >
      <SelectTrigger>
        <SelectValue placeholder="Select a schema..." />
      </SelectTrigger>
      <SelectContent>
        {schemas.map((s) => (
          <SelectItem key={s.name} value={s.name}>
            {s.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function TableDropdown({
  catalog,
  schema,
  value,
  onChange,
}: {
  catalog: string;
  schema: string;
  value: string | null;
  onChange: (value: string | null, fullName: string | null) => void;
}) {
  const { data } = useListTables({
    params: { catalog_name: catalog, schema_name: schema },
  });
  const tables = data?.data ?? [];

  const handleChange = (tableName: string) => {
    if (!tableName) {
      onChange(null, null);
      return;
    }
    const tableInfo = tables.find((t) => t.name === tableName);
    onChange(tableName, tableInfo?.full_name ?? null);
  };

  return (
    <Select
      value={value ?? ""}
      onValueChange={handleChange}
    >
      <SelectTrigger>
        <SelectValue placeholder="Select a table..." />
      </SelectTrigger>
      <SelectContent>
        {tables.map((t) => (
          <SelectItem key={t.name} value={t.name}>
            {t.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function DropdownSkeleton() {
  return <Skeleton className="h-10 w-full" />;
}

export function CatalogSelector({
  catalog,
  schema,
  table,
  onCatalogChange,
  onSchemaChange,
  onTableChange,
}: CatalogSelectorProps) {
  const handleCatalogChange = (newCatalog: string | null) => {
    onCatalogChange(newCatalog);
    // Reset child selections when parent changes
    onSchemaChange(null);
    onTableChange(null, null);
  };

  const handleSchemaChange = (newSchema: string | null) => {
    onSchemaChange(newSchema);
    // Reset table when schema changes
    onTableChange(null, null);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Catalog</Label>
        <Suspense fallback={<DropdownSkeleton />}>
          <CatalogDropdown value={catalog} onChange={handleCatalogChange} />
        </Suspense>
      </div>

      <div className="space-y-2">
        <Label>Schema</Label>
        {catalog ? (
          <Suspense fallback={<DropdownSkeleton />}>
            <SchemaDropdown
              catalog={catalog}
              value={schema}
              onChange={handleSchemaChange}
            />
          </Suspense>
        ) : (
          <Select disabled>
            <SelectTrigger>
              <SelectValue placeholder="Select a catalog first..." />
            </SelectTrigger>
          </Select>
        )}
      </div>

      <div className="space-y-2">
        <Label>Table</Label>
        {catalog && schema ? (
          <Suspense fallback={<DropdownSkeleton />}>
            <TableDropdown
              catalog={catalog}
              schema={schema}
              value={table}
              onChange={onTableChange}
            />
          </Suspense>
        ) : (
          <Select disabled>
            <SelectTrigger>
              <SelectValue placeholder="Select a schema first..." />
            </SelectTrigger>
          </Select>
        )}
      </div>
    </div>
  );
}
