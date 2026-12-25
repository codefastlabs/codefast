import type { JSX, ReactNode } from "react";

import { DocsNav } from "#components/docs-nav";
import { PageMain } from "#components/page-main";
import { useCurrentInView } from "#use-current-in-view";

/**
 * Props for {@link DocsLayout}.
 *
 * @since 0.0.1
 */
export interface DocsLayoutProps {
  readonly children: ReactNode;
  /** The sidebar's navigation, {@link DocsNav} by default. */
  readonly nav?: ReactNode;
}

/**
 * The docs frame: from 1024px a full-height sidebar column on ui's Sidebar surface, and the page beside it in the
 * `<main>` landmark. A navigation taller than the window scrolls on its own and starts with the current page in view.
 *
 * @since 0.0.1
 */
export function DocsLayout({ children, nav = <DocsNav /> }: DocsLayoutProps): JSX.Element {
  const currentInView = useCurrentInView();

  return (
    <div className="flex w-full flex-1 items-stretch">
      <aside className="hidden w-64 shrink-0 border-e border-sidebar-border bg-sidebar text-sidebar-foreground lg:block">
        <div
          className="sticky top-(--header-height) max-h-[calc(100dvh-var(--header-height))] overflow-y-auto ps-6 pe-4 pt-7 pb-12"
          ref={currentInView}
        >
          {nav}
        </div>
      </aside>
      <PageMain>{children}</PageMain>
    </div>
  );
}
