import * as React from "react";
import { Sidebar } from "@workspace/ui/components/sidebar";
import { SidebarWrapper } from "./sidebar-wrapper";
import { getSidebarProjects } from "./sidebar-projects";

// Server component that fetches data and passes to client component
export async function AppSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const projectItems = await getSidebarProjects();
  return <SidebarWrapper projects={projectItems} {...props} />;
}
