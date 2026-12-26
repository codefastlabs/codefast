import { cn } from "@codefast/ui/lib/utils";
import type { JSX } from "react";

import type { ScrollRegionProps } from "#components/scroll-region";
import { ScrollRegion } from "#components/scroll-region";

/** The one text style of the code in a panel, with the inner corners of the panel's frame, which its focus ring follows. */
const CODE_PRE_CLASS = "overflow-x-auto rounded-b-[calc(var(--radius-xl)-1px)] p-4 font-mono text-sm leading-6";

/**
 * Props for {@link CodePre}.
 *
 * @since 0.0.1
 */
export interface CodePreProps extends Omit<ScrollRegionProps, "as"> {
  /** What a screen reader calls the box, such as "main.ts, scrollable code". */
  readonly "aria-label": string;
}

/**
 * The box that code scrolls in: the `<pre>` of every code block, install command, captured output and signature.
 *
 * @since 0.0.1
 */
export function CodePre({ className, ...props }: CodePreProps): JSX.Element {
  return <ScrollRegion {...props} as="pre" className={cn(CODE_PRE_CLASS, className)} />;
}
