import type { JSX, ReactNode } from "react";

import { ScrollRegion } from "#components/scroll-region";

const TABLE_CLASS =
  "w-full text-sm [&_tbody_tr]:hover:bg-muted/50 [&_td]:border-t [&_td]:border-border [&_td]:p-2 [&_td]:align-top [&_th]:h-10 [&_th]:px-2 [&_th]:text-start [&_th]:font-medium [&_th]:whitespace-nowrap [&_thead+tbody_tr:first-child_td]:border-t-0 max-md:[&_tbody_tr]:block max-md:[&_tbody_tr]:border-t max-md:[&_tbody_tr]:border-border max-md:[&_tbody_tr]:py-2 max-md:[&_td]:block max-md:[&_td]:border-0 max-md:[&_td]:py-0.5 max-md:[&_thead]:hidden max-md:[&_tbody_tr:first-child]:border-0";

/**
 * Code in a stacked table's cell: kept whole while the table scrolls, broken anywhere once a phone stacks the rows.
 */
export const CELL_CODE_CLASS = "font-mono text-[0.875em] max-md:wrap-anywhere";

/**
 * A cell's column heading, shown before its value only below 768px, where the header row is hidden.
 */
export function MobileLabel({ children }: { readonly children: ReactNode }): JSX.Element {
  return <span className="me-2 text-xs text-muted-foreground md:hidden">{children}</span>;
}

/**
 * A reference table that scrolls sideways on a wide screen and stacks each row into a card below 768px: the first cell
 * titles the card, and each other cell reads its {@link MobileLabel} then its value.
 */
export function StackedTable({
  children,
  label,
}: {
  readonly children: ReactNode;
  readonly label: string;
}): JSX.Element {
  return (
    <ScrollRegion
      as="section"
      aria-label={`${label}, scrolls sideways`}
      className="overflow-x-auto rounded-lg border border-border"
    >
      <table className={TABLE_CLASS}>{children}</table>
    </ScrollRegion>
  );
}
