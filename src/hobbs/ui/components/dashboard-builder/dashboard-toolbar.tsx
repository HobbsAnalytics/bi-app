import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Save,
  FolderOpen,
  Plus,
  RefreshCw,
  ChevronLeft,
} from "lucide-react";

interface DashboardToolbarProps {
  dashboardName: string;
  onNameChange: (name: string) => void;
  onSave: () => void;
  onNew: () => void;
  onOpenList: () => void;
  onRefreshAll: () => void;
  isSaving: boolean;
  hasChanges: boolean;
  isViewingList: boolean;
}

export function DashboardToolbar({
  dashboardName,
  onNameChange,
  onSave,
  onNew,
  onOpenList,
  onRefreshAll,
  isSaving,
  hasChanges,
  isViewingList,
}: DashboardToolbarProps) {
  return (
    <div className="flex items-center gap-3 pb-4 border-b">
      {isViewingList ? (
        <h2 className="text-lg font-semibold">My Dashboards</h2>
      ) : (
        <>
          <Button variant="ghost" size="icon" onClick={onOpenList}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Input
            value={dashboardName}
            onChange={(e) => onNameChange(e.target.value)}
            className="max-w-xs font-semibold"
            placeholder="Dashboard Name"
          />
        </>
      )}

      <div className="flex-1" />

      {!isViewingList && (
        <>
          <Button variant="outline" size="sm" onClick={onRefreshAll}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh All
          </Button>
          <Button
            size="sm"
            onClick={onSave}
            disabled={isSaving || !dashboardName}
          >
            <Save className="h-4 w-4 mr-2" />
            {isSaving ? "Saving..." : hasChanges ? "Save*" : "Save"}
          </Button>
        </>
      )}

      <Button size="sm" onClick={onNew}>
        <Plus className="h-4 w-4 mr-2" />
        New Dashboard
      </Button>

      {!isViewingList && (
        <Button variant="outline" size="sm" onClick={onOpenList}>
          <FolderOpen className="h-4 w-4 mr-2" />
          Open
        </Button>
      )}
    </div>
  );
}
