import { Suspense, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useListCatalogs, useListSchemas } from "@/lib/api";

function useListServingEndpoints() {
  return useQuery({
    queryKey: ["serving-endpoints"],
    queryFn: async () => {
      const token = document.cookie
        .split("; ")
        .find((c) => c.startsWith("_db_obo_access_token="))
        ?.split("=")[1];
      const res = await fetch("/api/metric-view-builder/serving-endpoints", {
        headers: token ? { "X-Forwarded-Access-Token": token } : {},
      });
      if (!res.ok) throw new Error("Failed to fetch serving endpoints");
      return { data: (await res.json()) as { name: string }[] };
    },
  });
}
import { Play } from "lucide-react";

interface ConfigPanelProps {
  onGenerate: (config: {
    source_catalog: string;
    schema_filter: string[] | null;
    model_serving_endpoint: string;
    deploy_catalog: string;
    deploy_schema: string;
  }) => void;
  disabled?: boolean;
}

function CatalogDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const { data } = useListCatalogs();
  const catalogs = data?.data ?? [];

  return (
    <Select value={value} onValueChange={onChange}>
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

function SchemaChecklist({
  catalog,
  selected,
  onChange,
}: {
  catalog: string;
  selected: string[];
  onChange: (schemas: string[]) => void;
}) {
  const { data } = useListSchemas({ params: { catalog_name: catalog } });
  const schemas = (data?.data ?? []).filter(
    (s) => s.name !== "information_schema"
  );

  const toggleSchema = (name: string) => {
    if (selected.includes(name)) {
      onChange(selected.filter((s) => s !== name));
    } else {
      onChange([...selected, name]);
    }
  };

  const toggleAll = () => {
    if (selected.length === schemas.length) {
      onChange([]);
    } else {
      onChange(schemas.map((s) => s.name));
    }
  };

  return (
    <div className="space-y-2 max-h-48 overflow-y-auto">
      <div className="flex items-center gap-2 pb-1 border-b">
        <Checkbox
          checked={schemas.length > 0 && selected.length === schemas.length}
          onCheckedChange={toggleAll}
          id="select-all-schemas"
        />
        <label htmlFor="select-all-schemas" className="text-xs text-muted-foreground cursor-pointer">
          {selected.length === schemas.length ? "Deselect all" : "Select all"} ({schemas.length})
        </label>
      </div>
      {schemas.map((s) => (
        <div key={s.name} className="flex items-center gap-2">
          <Checkbox
            checked={selected.includes(s.name)}
            onCheckedChange={() => toggleSchema(s.name)}
            id={`schema-${s.name}`}
          />
          <label htmlFor={`schema-${s.name}`} className="text-sm cursor-pointer">
            {s.name}
          </label>
        </div>
      ))}
    </div>
  );
}

function EndpointDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const { data } = useListServingEndpoints();
  const endpoints = data?.data ?? [];

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue placeholder="Select a model..." />
      </SelectTrigger>
      <SelectContent>
        {endpoints.map((ep) => (
          <SelectItem key={ep.name} value={ep.name}>
            {ep.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function DropdownSkeleton() {
  return <Skeleton className="h-10 w-full" />;
}

export function ConfigPanel({ onGenerate, disabled }: ConfigPanelProps) {
  const [sourceCatalog, setSourceCatalog] = useState("system");
  const [selectedSchemas, setSelectedSchemas] = useState<string[]>([]);
  const [model, setModel] = useState("databricks-claude-sonnet-4-5");
  const [deployCatalog, setDeployCatalog] = useState("main");
  const [deploySchema, setDeploySchema] = useState("system_metrics");

  // Reset schemas when catalog changes
  useEffect(() => {
    setSelectedSchemas([]);
  }, [sourceCatalog]);

  const handleGenerate = () => {
    onGenerate({
      source_catalog: sourceCatalog,
      schema_filter: selectedSchemas.length > 0 ? selectedSchemas : null,
      model_serving_endpoint: model,
      deploy_catalog: deployCatalog,
      deploy_schema: deploySchema,
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Source</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Catalog</Label>
            <Suspense fallback={<DropdownSkeleton />}>
              <CatalogDropdown value={sourceCatalog} onChange={setSourceCatalog} />
            </Suspense>
          </div>
          <div className="space-y-2">
            <Label>Schemas (optional filter)</Label>
            {sourceCatalog ? (
              <Suspense fallback={<DropdownSkeleton />}>
                <SchemaChecklist
                  catalog={sourceCatalog}
                  selected={selectedSchemas}
                  onChange={setSelectedSchemas}
                />
              </Suspense>
            ) : (
              <p className="text-sm text-muted-foreground">Select a catalog first</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Model</CardTitle>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<DropdownSkeleton />}>
            <EndpointDropdown value={model} onChange={setModel} />
          </Suspense>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Deploy Target</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label>Catalog</Label>
            <Input value={deployCatalog} onChange={(e) => setDeployCatalog(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Schema</Label>
            <Input value={deploySchema} onChange={(e) => setDeploySchema(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Button onClick={handleGenerate} disabled={disabled || !sourceCatalog} className="w-full">
        <Play size={16} />
        Generate Metric Views
      </Button>
    </div>
  );
}
