import SidebarLayout from "@/components/apx/sidebar-layout";
import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { LayoutDashboard, MessageSquare, PieChart, Table2, FileSpreadsheet, User, LayoutGrid, Database, Layers, Terminal } from "lucide-react";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useAppConfig } from "@/lib/api";

export const Route = createFileRoute("/_sidebar")({
  component: () => <Layout />,
});

function Layout() {
  const location = useLocation();
  const { data: appConfigResp } = useAppConfig();
  const appConfig = appConfigResp?.data;

  // Hide feature links whose backend config is unset so new template users
  // aren't staring at pages that will 400.
  const showGenie = !!appConfig?.genie_space_id;
  const showEmbed = !!appConfig?.embed_dashboard_id;
  const showStoredProcs = (appConfig?.stored_procedures?.length ?? 0) > 0;

  const navItems = [
    {
      to: "/dashboard",
      label: "Custom Dashboard",
      icon: <LayoutDashboard size={16} />,
      match: (path: string) => path === "/dashboard",
      visible: true,
    },
    {
      to: "/chat",
      label: "Genie Chat",
      icon: <MessageSquare size={16} />,
      match: (path: string) => path === "/chat",
      visible: showGenie,
    },
    {
      to: "/analytics",
      label: "Databricks Dashboard",
      icon: <PieChart size={16} />,
      match: (path: string) => path === "/analytics",
      visible: showEmbed,
    },
    {
      to: "/orders",
      label: "Write Back",
      icon: <Table2 size={16} />,
      match: (path: string) => path === "/orders",
      visible: true,
    },
    {
      to: "/reports",
      label: "SQL Report Builder",
      icon: <FileSpreadsheet size={16} />,
      match: (path: string) => path === "/reports",
      visible: true,
    },
    {
      to: "/builder",
      label: "Custom Dashboard Builder",
      icon: <LayoutGrid size={16} />,
      match: (path: string) => path === "/builder",
      visible: true,
    },
    {
      to: "/metric-views",
      label: "Metric View Builder",
      icon: <Layers size={16} />,
      match: (path: string) => path === "/metric-views",
      visible: true,
    },
    {
      to: "/stored-proc",
      label: "Stored Procedure",
      icon: <Terminal size={16} />,
      match: (path: string) => path === "/stored-proc",
      visible: showStoredProcs,
    },
    {
      to: "/self-service",
      label: "Self Service Instructions",
      icon: <Database size={16} />,
      match: (path: string) => path === "/self-service",
      visible: true,
    },
    {
      to: "/profile",
      label: "Profile",
      icon: <User size={16} />,
      match: (path: string) => path === "/profile",
      visible: true,
    },
  ].filter((item) => item.visible);

  return (
    <SidebarLayout>
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.to}>
                <Link
                  to={item.to}
                  className={cn(
                    "flex items-center gap-2 p-2 rounded-lg",
                    item.match(location.pathname)
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarLayout>
  );
}
