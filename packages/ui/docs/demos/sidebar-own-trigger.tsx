import { Button } from "@codefast/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  useSidebar,
} from "@codefast/ui/sidebar";
import type { CSSProperties } from "react";

function MenuToggle() {
  const { isMobile, open, openMobile, toggleSidebar } = useSidebar("MenuToggle");
  const isShown = isMobile ? openMobile : open;

  return (
    <Button size="sm" variant="outline" onClick={toggleSidebar}>
      {isShown ? "Hide menu" : "Show menu"}
    </Button>
  );
}

export default function SidebarOwnTrigger() {
  return (
    // `transform-gpu` keeps the sidebar's fixed panel inside this box. An app does not need it.
    <div className="h-44 w-full max-w-md transform-gpu overflow-hidden rounded-lg border">
      <SidebarProvider
        className="h-full min-h-0"
        shortcutKey={false}
        style={{ "--sidebar-width": "10rem" } as CSSProperties}
      >
        <Sidebar className="h-full" mobileTitle="Menu">
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive>Inbox</SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton>Projects</SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset asChild>
          <div className="items-start p-4">
            <MenuToggle />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
