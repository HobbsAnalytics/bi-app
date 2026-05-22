import { useState, useCallback, useRef } from "react";
import type { GeneratedMetricView, ProgressEvent, SSEEvent } from "@/components/metric-view-builder/types";

interface MetricViewGenerationState {
  isRunning: boolean;
  progress: ProgressEvent | null;
  result: GeneratedMetricView[] | null;
  error: string | null;
  messages: string[];
}

interface MetricViewGenerationActions {
  start: (config: {
    source_catalog: string;
    schema_filter: string[] | null;
    model_serving_endpoint: string;
    deploy_catalog: string;
    deploy_schema: string;
  }) => void;
  cancel: () => void;
  reset: () => void;
}

export function useMetricViewGeneration(): MetricViewGenerationState & MetricViewGenerationActions {
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<ProgressEvent | null>(null);
  const [result, setResult] = useState<GeneratedMetricView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<string[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const start = useCallback((config: {
    source_catalog: string;
    schema_filter: string[] | null;
    model_serving_endpoint: string;
    deploy_catalog: string;
    deploy_schema: string;
  }) => {
    setIsRunning(true);
    setProgress(null);
    setResult(null);
    setError(null);
    setMessages([]);

    const controller = new AbortController();
    abortRef.current = controller;

    const token = document.cookie
      .split("; ")
      .find((c) => c.startsWith("_db_obo_access_token="))
      ?.split("=")[1];

    fetch("/api/metric-view-builder/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { "X-Forwarded-Access-Token": token } : {}),
      },
      body: JSON.stringify(config),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          const text = await response.text();
          throw new Error(`HTTP ${response.status}: ${text}`);
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split("\n\n");
          buffer = parts.pop() || "";

          for (const part of parts) {
            const dataLine = part
              .split("\n")
              .find((l) => l.startsWith("data: "));
            if (!dataLine) continue;

            try {
              const event: SSEEvent = JSON.parse(dataLine.slice(6));

              if (event.type === "progress") {
                const p = event.payload as unknown as ProgressEvent;
                setProgress(p);
                const msg = p.message;
                if (msg) {
                  setMessages((prev) => [...prev, msg]);
                }
              } else if (event.type === "result") {
                const payload = event.payload as unknown as { metric_views: GeneratedMetricView[] };
                setResult(payload.metric_views);
              } else if (event.type === "error") {
                setError((event.payload as unknown as { message: string }).message);
              } else if (event.type === "done") {
                // stream complete
              }
            } catch {
              // skip malformed events
            }
          }
        }
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err.message || "Unknown error");
        }
      })
      .finally(() => {
        setIsRunning(false);
        abortRef.current = null;
      });
  }, []);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setIsRunning(false);
    setProgress(null);
    setResult(null);
    setError(null);
    setMessages([]);
  }, []);

  return { isRunning, progress, result, error, messages, start, cancel, reset };
}
