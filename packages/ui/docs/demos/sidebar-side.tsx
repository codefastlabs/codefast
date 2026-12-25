import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@codefast/ui/sidebar";
import type { CSSProperties } from "react";

export default function SidebarSide() {
  return (
    // `transform-gpu` keeps the sidebar's fixed panel inside this box. An app does not need it.
    <div className="h-56 w-full max-w-xl transform-gpu overflow-hidden rounded-lg border">
      <SidebarProvider
        className="h-full min-h-0"
        shortcutKey={false}
        style={{ "--sidebar-width": "12rem" } as CSSProperties}
      >
        <SidebarInset asChild>
          <div>
            <header className="flex h-12 items-center justify-between border-b ps-4 pe-3">
              <span className="text-sm font-medium">Release plan</span>
              <SidebarTrigger className="rotate-180" />
            </header>
            <p className="p-4 text-sm text-muted-foreground">The button above opens and closes the details.</p>
          </div>
        </SidebarInset>
        <Sidebar className="h-full" mobileTitle="Details" side="right">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Details</SidebarGroupLabel>
              <SidebarGroupContent>
                <dl className="grid grid-cols-2 gap-y-2 px-2">
                  <dt className="text-sidebar-foreground/70">Owner</dt>
                  <dd>Maya</dd>
                  <dt className="text-sidebar-foreground/70">Due</dt>
                  <dd>Friday</dd>
                </dl>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
      </SidebarProvider>
    </div>
  );
}
