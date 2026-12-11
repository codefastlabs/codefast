import type { JSX, ReactNode } from "react";

import { DocsNav } from "#components/docs-nav";

/**
 * The docs frame: from 1024px a full-height sidebar column on ui's Sidebar surface, and the page beside it.
 *
 * @since 0.0.1
 */
export function DocsLayout({ children }: { readonly children: ReactNode }): JSX.Element {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 items-stretch">
      <aside className="hidden w-64 shrink-0 border-e border-sidebar-border bg-sidebar text-sidebar-foreground lg:block">
        <div className="sticky top-(--header-height) max-h-[calc(100dvh-var(--header-height))] overflow-y-auto ps-6 pe-4 pt-7 pb-12">
          <DocsNav />
        </div>
      </aside>
      {children}
    </div>
  );
}
