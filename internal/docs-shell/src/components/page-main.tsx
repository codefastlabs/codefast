import { cn } from "@codefast/ui/lib/utils";
import type { JSX, ReactNode } from "react";

/**
 * The id of the page's `<main>`, which "Skip to content" and "Back to top" link to.
 */
export const MAIN_ID = "main";

/**
 * The page's `<main>` landmark: the content alone, so a sidebar or category rail beside it stays outside and "Skip to
 * content" lands past it.
 *
 * @remarks
 * Each page frame renders it, not the document, because only the frame knows which of its parts are navigation.
 */
export function PageMain({
  children,
  className,
}: {
  readonly children: ReactNode;
  readonly className?: string | undefined;
}): JSX.Element {
  return (
    <main className={cn("flex min-w-0 flex-1 flex-col", className)} id={MAIN_ID} tabIndex={-1}>
      {children}
    </main>
  );
}
