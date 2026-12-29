import type { TagProps } from "@internal/docs-content/vocabulary";
import type { JSX, ReactNode } from "react";

import { useMessages } from "#messages/context";
import { ScrollRegion } from "#parts/scroll-region";

/**
 * Props for {@link Anatomy}.
 *
 * @since 0.0.1
 */
export interface AnatomyProps extends TagProps<"Anatomy"> {
  readonly children?: ReactNode;
}

function Note({ children, term }: { readonly children: string; readonly term: string }): JSX.Element {
  return (
    <div className="flex flex-col gap-2">
      <dt className="text-xs font-medium text-muted-foreground">{term}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

/**
 * How a component's parts nest: the page's list drawn as a tree, beside the parts its reader writes and what the
 * component renders on its own, or above them where half the card is too narrow for the tree.
 *
 * @remarks
 * In an item the first code span names the part; what follows it, such as the props that matter there, is muted.
 *
 * @since 0.0.1
 */
export function Anatomy({ children, renders, write }: AnatomyProps): JSX.Element {
  const { anatomy, table } = useMessages();

  return (
    <div
      className="@container overflow-hidden rounded-xl bg-card text-card-foreground shadow-xs ring-1 ring-foreground/10"
      data-slot="anatomy"
    >
      {/* Two halves, or two rows when the tree needs more than one. The card cuts the border the notes do not share. */}
      <div className="flex flex-wrap">
        {/* The lists have an empty marker, not none, which would cost them their role in Safari. */}
        <ScrollRegion
          as="section"
          aria-label={table.scrolls(anatomy.parts)}
          className="max-w-full min-w-full shrink-0 grow basis-[max-content] overflow-x-auto rounded-xl p-4 font-mono text-sm leading-6 whitespace-nowrap text-muted-foreground @min-[600px]:min-w-1/2 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-sm [&_li>code:first-child]:text-foreground [&_ul]:list-[''] [&_ul]:gap-0 [&_ul]:p-0 [&_ul_ul]:ms-1.5 [&_ul_ul]:border-s [&_ul_ul]:border-border [&_ul_ul]:ps-6"
        >
          {children}
        </ScrollRegion>
        <dl className="-ms-px -mt-px flex min-w-full grow basis-[calc(50%+1px)] flex-col gap-4 border-s border-t border-border bg-muted/50 p-4 @min-[600px]:min-w-1/2">
          <Note term={anatomy.write}>{write}</Note>
          {renders === undefined ? null : <Note term={anatomy.renders}>{renders}</Note>}
        </dl>
      </div>
    </div>
  );
}
