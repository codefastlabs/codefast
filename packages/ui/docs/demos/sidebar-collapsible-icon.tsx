import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@codefast/ui/sidebar";
import { CalendarIcon, FolderIcon, InboxIcon, SettingsIcon } from "lucide-react";

const ITEMS = [
  { icon: InboxIcon, title: "Inbox" },
  { icon: FolderIcon, title: "Projects" },
  { icon: CalendarIcon, title: "Calendar" },
] as const;

export default function SidebarCollapsibleIcon() {
  return (
    // `transform-gpu` makes this box the containing block of the sidebar's fixed panel, so it stays inside the box.
    <div className="h-72 w-full max-w-xl transform-gpu overflow-hidden rounded-lg border">
      <SidebarProvider className="h-full min-h-0" defaultOpen={false} shortcutKey={false}>
        <Sidebar className="h-full" collapsible="icon">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Workspace</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {ITEMS.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton isActive={item.title === "Inbox"} tooltip={item.title}>
                        <item.icon />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Settings">
                  <SettingsIcon />
                  <span>Settings</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset asChild>
          <div>
            <header className="flex h-12 items-center gap-2 border-b px-3">
              <SidebarTrigger />
              <span className="text-sm font-medium">Inbox</span>
            </header>
            <div className="p-4 text-sm text-muted-foreground">
              Press the button or click the rail to expand the sidebar.
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
