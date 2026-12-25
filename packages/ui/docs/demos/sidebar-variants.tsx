import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@codefast/ui/sidebar";
import type { CSSProperties } from "react";

const VARIANTS = ["sidebar", "floating", "inset"] as const;

export default function SidebarVariants() {
  return (
    <div className="grid w-full gap-4 md:grid-cols-3">
      {VARIANTS.map((variant) => (
        // `transform-gpu` keeps the sidebar's fixed panel inside this box. An app does not need it.
        <div key={variant} className="h-24 transform-gpu overflow-hidden rounded-lg border md:h-44">
          <SidebarProvider
            className="h-full min-h-0"
            shortcutKey={false}
            style={{ "--sidebar-width": "7rem" } as CSSProperties}
          >
            <Sidebar className="h-full" variant={variant}>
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
              <div className="gap-2 p-2">
                <SidebarTrigger />
                <span className="px-1.5 font-mono text-xs">{variant}</span>
              </div>
            </SidebarInset>
          </SidebarProvider>
        </div>
      ))}
    </div>
  );
}
