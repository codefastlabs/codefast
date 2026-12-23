// #region route
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@codefast/ui/sidebar";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
// #endregion

import { AppSidebar } from "./app-sidebar";

// #region route
const readSidebarOpen = createServerFn().handler(() => getCookie("sidebar_state") !== "false");

export const Route = createFileRoute("/_app")({
  component: AppLayout,
  gcTime: 0,
  loader: () => readSidebarOpen(),
});

function AppLayout() {
  return (
    <SidebarProvider defaultOpen={Route.useLoaderData()}>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-12 items-center border-b px-3">
          <SidebarTrigger />
        </header>
        <div className="p-6">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
// #endregion
