import { useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Square } from "lucide-react";
import type { ProgressEvent } from "./types";

const STAGE_LABELS: Record<string, string> = {
  discovery: "Discovering Schemas",
  metadata: "Gathering Metadata",
  classification: "Classifying Tables",
  split: "Splitting Star Schemas",
  validation: "Validating Joins",
  generation: "Generating YAML",
  post_processing: "Post-Processing",
};

interface PipelineProgressProps {
  progress: ProgressEvent | null;
  messages: string[];
  error: string | null;
  onCancel: () => void;
}

export function PipelineProgress({ progress, messages, error, onCancel }: PipelineProgressProps) {
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const stageLabel = progress ? STAGE_LABELS[progress.stage] || progress.stage : "Starting...";
  const percent = progress?.percent ?? 0;

  return (
    <Card className="flex flex-col h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Generating Metric Views</CardTitle>
          <Button variant="outline" size="sm" onClick={onCancel}>
            <Square size={14} />
            Cancel
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col gap-4 min-h-0">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <Badge variant="outline">{stageLabel}</Badge>
            <span className="text-muted-foreground">{percent}%</span>
          </div>
          <Progress value={percent} />
        </div>

        {error && (
          <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm">
            {error}
          </div>
        )}

        <ScrollArea className="flex-1 min-h-0 border rounded-md">
          <div className="p-3 space-y-1 font-mono text-xs">
            {messages.map((msg, i) => (
              <div key={i} className="text-muted-foreground">
                {msg}
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
