export interface GeneratedMetricView {
  name: string;
  fact_table: string;
  yaml_content: string;
  dimension_count: number;
  measure_count: number;
}

export interface ProgressEvent {
  stage: string;
  percent: number;
  message: string;
}

export interface SSEEvent {
  type: "progress" | "result" | "error" | "done";
  payload: Record<string, unknown>;
}

export interface DeployResult {
  name: string;
  full_name: string;
  success: boolean;
  error?: string | null;
}
