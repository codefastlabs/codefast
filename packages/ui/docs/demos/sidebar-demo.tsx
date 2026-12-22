// #region usage
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@codefast/ui/sidebar";
import { CalendarIcon, FolderIcon, InboxIcon } from "lucide-react";
import type { CSSProperties } from "react";
// #endregion

export default function SidebarDemo() {
  return (
    // #region usage
    <SidebarProvider
      className="h-44 min-h-0 w-80 overflow-hidden rounded-lg border"
      shortcutKey={false}
      style={{ "--sidebar-width": "10rem" } as CSSProperties}
    >
      <Sidebar collapsible="none">
        <SidebarHeader className="px-4 text-sm font-medium">Acme</SidebarHeader>
        <SidebarContent>
          <SidebarGroup className="pt-0">
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive>
                    <InboxIcon />
                    <span>Inbox</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge>4</SidebarMenuBadge>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton>
                    <FolderIcon />
                    <span>Projects</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton>
                    <CalendarIcon />
                    <span>Calendar</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset className="p-4 text-sm text-muted-foreground">4 unread messages</SidebarInset>
    </SidebarProvider>
    // #endregion
  );
}
