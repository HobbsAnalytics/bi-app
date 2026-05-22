import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Rocket, RotateCcw, Loader2 } from "lucide-react";
import { YamlViewer } from "./yaml-viewer";
import { DeployStatus } from "./deploy-status";
import type { GeneratedMetricView, DeployResult } from "./types";

interface ResultsPanelProps {
  metricViews: GeneratedMetricView[];
  deployCatalog: string;
  deploySchema: string;
  onStartOver: () => void;
}

export function ResultsPanel({
  metricViews,
  deployCatalog,
  deploySchema,
  onStartOver,
}: ResultsPanelProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [deployStatuses, setDeployStatuses] = useState<Record<string, DeployResult>>({});
  const [deploying, setDeploying] = useState<string | null>(null);
  const [deployingAll, setDeployingAll] = useState(false);

  const token = document.cookie
    .split("; ")
    .find((c) => c.startsWith("_db_obo_access_token="))
    ?.split("=")[1];

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { "X-Forwarded-Access-Token": token } : {}),
  };

  const deploySingle = async (mv: GeneratedMetricView) => {
    setDeploying(mv.name);
    try {
      const res = await fetch("/api/metric-view-builder/deploy", {
        method: "POST",
        headers,
        body: JSON.stringify({
          metric_view_name: mv.name,
          yaml_content: mv.yaml_content,
          deploy_catalog: deployCatalog,
          deploy_schema: deploySchema,
        }),
      });
      const result: DeployResult = await res.json();
      setDeployStatuses((prev) => ({ ...prev, [mv.name]: result }));
    } catch (err) {
      setDeployStatuses((prev) => ({
        ...prev,
        [mv.name]: { name: mv.name, full_name: "", success: false, error: String(err) },
      }));
    } finally {
      setDeploying(null);
    }
  };

  const deployAll = async () => {
    setDeployingAll(true);
    try {
      const res = await fetch("/api/metric-view-builder/deploy-all", {
        method: "POST",
        headers,
        body: JSON.stringify({
          metric_views: metricViews.map((mv) => ({
            metric_view_name: mv.name,
            yaml_content: mv.yaml_content,
            deploy_catalog: deployCatalog,
            deploy_schema: deploySchema,
          })),
        }),
      });
      const results: DeployResult[] = await res.json();
      const statusMap: Record<string, DeployResult> = {};
      for (const r of results) {
        statusMap[r.name] = r;
      }
      setDeployStatuses((prev) => ({ ...prev, ...statusMap }));
    } catch (err) {
      console.error("Deploy all failed:", err);
    } finally {
      setDeployingAll(false);
    }
  };

  const selected = metricViews[selectedIndex];

  return (
    <div className="flex gap-4 h-[calc(100vh-10rem)]">
      {/* Left panel - list of metric views */}
      <div className="w-80 shrink-0 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">
            {metricViews.length} Metric View{metricViews.length !== 1 ? "s" : ""}
          </h3>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onStartOver}>
              <RotateCcw size={14} />
              Start Over
            </Button>
          </div>
        </div>

        <Button onClick={deployAll} disabled={deployingAll} className="w-full">
          {deployingAll ? <Loader2 size={14} className="animate-spin" /> : <Rocket size={14} />}
          Deploy All to {deployCatalog}.{deploySchema}
        </Button>

        <ScrollArea className="flex-1">
          <div className="space-y-2 pr-2">
            {metricViews.map((mv, i) => {
              const status = deployStatuses[mv.name];
              const isDeploying = deploying === mv.name;

              return (
                <Card
                  key={mv.name}
                  className={`cursor-pointer transition-colors ${
                    i === selectedIndex ? "border-primary" : "hover:border-muted-foreground/30"
                  }`}
                  onClick={() => setSelectedIndex(i)}
                >
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{mv.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{mv.fact_table}</p>
                      </div>
                      <DeployStatus
                        status={status?.success ? "success" : status?.error ? "error" : "pending"}
                        error={status?.error}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex gap-2">
                        <Badge variant="secondary" className="text-xs">
                          {mv.dimension_count} dims
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {mv.measure_count} measures
                        </Badge>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isDeploying || status?.success === true}
                        onClick={(e) => {
                          e.stopPropagation();
                          deploySingle(mv);
                        }}
                      >
                        {isDeploying ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <Rocket size={12} />
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      </div>

      {/* Right panel - YAML viewer */}
      <div className="flex-1 min-w-0">
        {selected ? (
          <YamlViewer name={selected.name} yaml={selected.yaml_content} />
        ) : (
          <Card className="h-full flex items-center justify-center">
            <p className="text-muted-foreground">Select a metric view to preview</p>
          </Card>
        )}
      </div>
    </div>
  );
}
