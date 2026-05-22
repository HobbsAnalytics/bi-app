import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";
import { Layers, AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfigPanel } from "@/components/metric-view-builder/config-panel";
import { PipelineProgress } from "@/components/metric-view-builder/pipeline-progress";
import { ResultsPanel } from "@/components/metric-view-builder/results-panel";
import { useMetricViewGeneration } from "@/hooks/use-metric-view-sse";

export const Route = createFileRoute("/_sidebar/metric-views")({
  component: () => <MetricViewBuilderPage />,
});

type Phase = "configure" | "generating" | "results";

function MetricViewBuilderPage() {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          onReset={reset}
          fallbackRender={({ error, resetErrorBoundary }) => (
            <Card className="m-4">
              <CardContent className="flex items-center gap-3 p-6">
                <AlertCircle className="h-5 w-5 text-destructive" />
                <div className="flex-1">
                  <p className="font-medium">Something went wrong</p>
                  <p className="text-sm text-muted-foreground">{error.message}</p>
                </div>
                <Button variant="outline" onClick={resetErrorBoundary}>
                  Try again
                </Button>
              </CardContent>
            </Card>
          )}
        >
          <MetricViewBuilderContent />
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}

function MetricViewBuilderContent() {
  const generation = useMetricViewGeneration();
  const [deployCatalog, setDeployCatalog] = useState("main");
  const [deploySchema, setDeploySchema] = useState("system_metrics");

  const phase: Phase = generation.isRunning
    ? "generating"
    : generation.result
      ? "results"
      : "configure";

  const handleGenerate = (config: {
    source_catalog: string;
    schema_filter: string[] | null;
    model_serving_endpoint: string;
    deploy_catalog: string;
    deploy_schema: string;
  }) => {
    setDeployCatalog(config.deploy_catalog);
    setDeploySchema(config.deploy_schema);
    generation.start(config);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-2">
        <Layers className="h-5 w-5" />
        <h1 className="text-xl font-semibold">Metric View Builder</h1>
      </div>

      {phase === "configure" && (
        <div className="max-w-lg">
          <p className="text-sm text-muted-foreground mb-4">
            Automatically generate Databricks Metric View YAML definitions from your catalog's
            table schemas using LLM-powered analysis. Select a source catalog, optionally filter
            schemas, then generate and deploy.
          </p>
          <ConfigPanel
            onGenerate={handleGenerate}
            disabled={generation.isRunning}
          />
        </div>
      )}

      {phase === "generating" && (
        <div className="max-w-2xl h-[calc(100vh-12rem)]">
          <PipelineProgress
            progress={generation.progress}
            messages={generation.messages}
            error={generation.error}
            onCancel={generation.cancel}
          />
        </div>
      )}

      {phase === "results" && generation.result && (
        <ResultsPanel
          metricViews={generation.result}
          deployCatalog={deployCatalog}
          deploySchema={deploySchema}
          onStartOver={generation.reset}
        />
      )}
    </div>
  );
}
