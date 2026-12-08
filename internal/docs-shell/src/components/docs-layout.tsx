import type { JSX, ReactNode } from "react";

import { DocsNav } from "#components/docs-nav";

/**
 * The docs frame: the sidebar from 1024px, and the page beside it.
 */
export function DocsLayout({ children }: { readonly children: ReactNode }): JSX.Element {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] gap-10 px-4 lg:px-6">
      <aside className="sticky top-(--header-height) hidden max-h-[calc(100dvh-var(--header-height))] w-[216px] shrink-0 overflow-y-auto py-8 lg:block">
        <DocsNav />
      </aside>
      {children}
    </div>
  );
}
