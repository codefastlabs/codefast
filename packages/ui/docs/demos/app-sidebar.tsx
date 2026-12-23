import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@codefast/ui/sidebar";
import { Link } from "@tanstack/react-router";
import { FolderIcon, InboxIcon } from "lucide-react";

const PAGES = [
  { icon: InboxIcon, title: "Inbox", to: "/" },
  { icon: FolderIcon, title: "Projects", to: "/projects" },
] as const;

export function AppSidebar() {
  const { setOpenMobile } = useSidebar("AppSidebar");

  return (
    <Sidebar collapsible="icon" mobileTitle="Menu">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label="Main">
              <SidebarMenu>
                {PAGES.map((page) => (
                  <SidebarMenuItem key={page.to}>
                    <SidebarMenuButton asChild tooltip={page.title}>
                      <Link
                        activeProps={{ "data-active": true }}
                        to={page.to}
                        onClick={() => {
                          setOpenMobile(false);
                        }}
                      >
                        <page.icon />
                        <span>{page.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
