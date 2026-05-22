import { Badge } from "@/components/ui/badge";

interface DeployStatusProps {
  status: "pending" | "success" | "error";
  error?: string | null;
}

export function DeployStatus({ status, error }: DeployStatusProps) {
  if (status === "success") {
    return <Badge variant="default" className="bg-green-600 hover:bg-green-700">Deployed</Badge>;
  }
  if (status === "error") {
    return (
      <Badge variant="destructive" title={error || "Deployment failed"}>
        Failed
      </Badge>
    );
  }
  return <Badge variant="outline">Not deployed</Badge>;
}
