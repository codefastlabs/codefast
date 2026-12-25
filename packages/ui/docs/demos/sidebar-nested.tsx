import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@codefast/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
} from "@codefast/ui/sidebar";
import { BookOpenIcon, ChevronDownIcon, RocketIcon } from "lucide-react";
import { useState } from "react";

const SECTIONS = [
  { icon: BookOpenIcon, pages: ["Installation", "Theming", "Testing"], title: "Guides" },
  { icon: RocketIcon, pages: ["Changelog", "Roadmap"], title: "Releases" },
];

export default function SidebarNested() {
  const [currentPage, setCurrentPage] = useState("Theming");

  return (
    <SidebarProvider className="h-64 min-h-0 w-auto overflow-hidden rounded-lg border" shortcutKey={false}>
      <Sidebar collapsible="none">
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {SECTIONS.map((section) => (
                <Collapsible
                  key={section.title}
                  asChild
                  className="group/section"
                  defaultOpen={section.pages.includes(currentPage)}
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton>
                        <section.icon />
                        <span>{section.title}</span>
                        <ChevronDownIcon className="ms-auto transition-transform group-data-open/section:rotate-180" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {section.pages.map((page) => (
                          <SidebarMenuSubItem key={page}>
                            <SidebarMenuSubButton
                              aria-current={page === currentPage ? "page" : undefined}
                              href={`#${page.toLowerCase()}`}
                              isActive={page === currentPage}
                              onClick={(event) => {
                                event.preventDefault();
                                setCurrentPage(page);
                              }}
                            >
                              <span>{page}</span>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  );
}
