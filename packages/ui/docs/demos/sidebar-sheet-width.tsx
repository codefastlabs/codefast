import { Sidebar, SidebarContent, useSidebar } from "@codefast/ui/sidebar";
import type { CSSProperties } from "react";

// #region sidebar
export function AppSidebar() {
  const { isMobile } = useSidebar("AppSidebar");

  return (
    <Sidebar style={isMobile ? ({ "--sidebar-width": "20rem" } as CSSProperties) : undefined}>
      <SidebarContent />
    </Sidebar>
  );
}
// #endregion
