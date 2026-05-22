import { useGetEmbedDashboardSuspense } from "@/lib/api";
import selector from "@/lib/selector";

export function DatabricksDashboard() {
  const { data: embedInfo } = useGetEmbedDashboardSuspense(selector());

  return (
    <div className="w-full h-full">
      <iframe
        src={embedInfo.embed_url}
        className="w-full h-full border-0 rounded-lg"
        title="Databricks Dashboard"
        allow="fullscreen"
      />
    </div>
  );
}
