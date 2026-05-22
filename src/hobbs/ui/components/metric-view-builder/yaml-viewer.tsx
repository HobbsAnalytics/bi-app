import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Copy, Check } from "lucide-react";

interface YamlViewerProps {
  name: string;
  yaml: string;
}

export function YamlViewer({ name, yaml }: YamlViewerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(yaml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="flex flex-col h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-mono">{name}</CardTitle>
          <Button variant="outline" size="sm" onClick={handleCopy}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex-1 min-h-0 overflow-auto">
        <pre className="text-xs font-mono whitespace-pre-wrap bg-muted p-4 rounded-md overflow-auto max-h-[calc(100vh-20rem)]">
          {yaml}
        </pre>
      </CardContent>
    </Card>
  );
}
