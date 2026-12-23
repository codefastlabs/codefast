import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@codefast/ui/sidebar";
import { FolderIcon, InboxIcon } from "lucide-react";
import { useState } from "react";

const PAGES = [
  { icon: InboxIcon, text: "4 unread messages", title: "Inbox" },
  { icon: FolderIcon, text: "2 open projects", title: "Projects" },
] as const;

type Page = (typeof PAGES)[number];

interface AppMenuProps {
  readonly current: Page;
  readonly onOpen: (page: Page) => void;
}

/** Buttons stand in for the router's links, so the demo stays on this page. */
function AppMenu({ current, onOpen }: AppMenuProps) {
  const { setOpenMobile } = useSidebar("AppMenu");

  return (
    <nav aria-label="Demo app">
      <SidebarMenu>
        {PAGES.map((page) => (
          <SidebarMenuItem key={page.title}>
            <SidebarMenuButton
              aria-current={page === current ? "page" : undefined}
              isActive={page === current}
              tooltip={page.title}
              onClick={() => {
                onOpen(page);
                setOpenMobile(false);
              }}
            >
              <page.icon />
              <span>{page.title}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </nav>
  );
}

export default function AppSidebarDemo() {
  const [page, setPage] = useState<Page>(PAGES[0]);

  return (
    // `transform-gpu` keeps the sidebar's fixed panel inside this box. An app does not need it.
    <div className="h-64 w-144 max-w-full transform-gpu overflow-hidden rounded-lg border">
      <SidebarProvider className="h-full min-h-0" shortcutKey={false}>
        <Sidebar className="h-full" collapsible="icon" mobileTitle="Menu">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <AppMenu current={page} onOpen={setPage} />
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset asChild>
          <div>
            <header className="flex h-12 items-center gap-2 border-b px-3">
              <SidebarTrigger />
              <span className="text-sm font-medium">{page.title}</span>
            </header>
            <p className="p-4 text-sm text-muted-foreground">{page.text}</p>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
