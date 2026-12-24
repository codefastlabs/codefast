import { cn } from "@codefast/ui/lib/utils";
import type { JSX, ReactNode } from "react";

import { ScrollRegion } from "#components/scroll-region";

const TABLE_CLASS =
  "w-full text-sm [&_tbody_tr]:hover:bg-muted/50 [&_td]:border-t [&_td]:border-border [&_td]:p-2 [&_td]:align-top [&_th]:h-10 [&_th]:border-b [&_th]:border-border [&_th]:px-2 [&_th]:text-start [&_th]:font-medium [&_th]:whitespace-nowrap [&_thead+tbody_tr:first-child_td]:border-t-0 max-md:[&_tr]:block max-md:[&_tr]:px-3 max-md:[&_tr]:py-2.5 max-md:[&_tbody_tr]:border-t max-md:[&_tbody_tr]:border-border max-md:[&_tbody_tr:first-child]:border-t-0 max-md:[&_td]:flow-root max-md:[&_td]:border-t-0 max-md:[&_td]:py-0.5 max-md:[&_td]:ps-[131px] max-md:[&_td]:pe-0 max-md:[&_td:first-child]:p-0 max-md:[&_td:first-child]:pb-1 max-md:[&_td:first-child]:font-medium";

/**
 * On a phone, the header row of a titled table: its first heading alone, as a line above the cards.
 */
const TITLED_HEAD_CLASS =
  "max-md:[&_thead]:block max-md:[&_thead]:border-b max-md:[&_thead]:border-border max-md:[&_th]:h-auto max-md:[&_th]:border-b-0 max-md:[&_th]:p-0 max-md:[&_th]:whitespace-normal max-md:[&_th]:wrap-anywhere max-md:[&_th:first-child]:block max-md:[&_th:not(:first-child)]:hidden";

/**
 * Code in a stacked table's cell: kept whole while the table scrolls, broken anywhere once a phone stacks the rows.
 *
 * @since 0.0.1
 */
export const CELL_CODE_CLASS = "font-mono text-[0.875em] max-md:wrap-anywhere";

/**
 * A cell's column heading, shown only below 768px, where the header row is hidden: it sits in its own column beside
 * the value.
 *
 * @since 0.0.1
 */
export function MobileLabel({ children }: { readonly children: ReactNode }): JSX.Element {
  return (
    <span className="float-start -ms-[131px] w-[119px] pt-0.5 font-sans text-xs leading-4 font-normal text-muted-foreground md:hidden">
      {children}
    </span>
  );
}

/**
 * A reference table that scrolls sideways on a wide screen and stacks each row into a card below 768px: the first cell
 * titles the card, and every other cell sets its {@link MobileLabel} beside its value. The header row is hidden there,
 * unless the table is `titled`.
 *
 * @since 0.0.1
 */
export function StackedTable({
  children,
  label,
  titled = false,
}: {
  readonly children: ReactNode;
  readonly label: string;
  /** Whether the first heading names what the rows belong to, so a phone keeps it above the cards. */
  readonly titled?: boolean | undefined;
}): JSX.Element {
  return (
    <ScrollRegion
      as="section"
      aria-label={`${label}, scrolls sideways`}
      className="overflow-x-auto rounded-lg border border-border"
    >
      <table className={cn(TABLE_CLASS, titled ? TITLED_HEAD_CLASS : "max-md:[&_thead]:hidden")}>{children}</table>
    </ScrollRegion>
  );
}
