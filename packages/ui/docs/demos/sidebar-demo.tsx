import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@codefast/ui/sidebar";
import { CalendarIcon, FolderIcon, InboxIcon } from "lucide-react";
import type { CSSProperties } from "react";

export default function SidebarDemo() {
  return (
    // `transform-gpu` keeps the sidebar's fixed panel inside this box. An app does not need it.
    <div className="h-52 w-full max-w-md transform-gpu overflow-hidden rounded-lg border">
      <SidebarProvider
        className="h-full min-h-0"
        shortcutKey={false}
        style={{ "--sidebar-width": "11rem" } as CSSProperties}
      >
        <Sidebar className="h-full" collapsible="icon">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Workspace</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton isActive tooltip="Inbox">
                      <InboxIcon />
                      <span>Inbox</span>
                    </SidebarMenuButton>
                    <SidebarMenuBadge>4</SidebarMenuBadge>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton tooltip="Projects">
                      <FolderIcon />
                      <span>Projects</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton tooltip="Calendar">
                      <CalendarIcon />
                      <span>Calendar</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset asChild>
          <div>
            <header className="flex h-12 items-center gap-2 border-b px-3">
              <SidebarTrigger />
              <span className="text-sm font-medium">Inbox</span>
            </header>
            <p className="p-4 text-sm text-muted-foreground">The button above opens and closes the sidebar.</p>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
