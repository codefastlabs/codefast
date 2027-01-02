import type { JSX, ReactNode } from "react";
import { Children, isValidElement } from "react";

/**
 * Props for {@link Fit}.
 *
 * @since 0.0.1
 */
export interface FitProps {
  readonly children?: ReactNode;
}

/** The blocks under each level-3 heading, the heading first. */
function groupsOf(children: ReactNode): ReadonlyArray<ReadonlyArray<ReactNode>> {
  const groups: Array<Array<ReactNode>> = [];

  for (const child of Children.toArray(children)) {
    const group = groups.at(-1);

    if (group === undefined || (isValidElement(child) && child.type === "h3")) {
      groups.push([child]);
    } else {
      group.push(child);
    }
  }

  return groups;
}

/**
 * When a package suits a project and when another serves it better: a card per heading, as many 320px-wide columns as
 * fit.
 *
 * @since 0.0.1
 */
export function Fit({ children }: FitProps): JSX.Element {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-4">
      {groupsOf(children).map((group, index) => (
        <div
          className="flex flex-col gap-3 rounded-xl bg-card p-4 shadow-xs ring-1 ring-foreground/10 [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.875em] [&_h3]:text-base [&_h3]:leading-snug [&_h3]:font-medium [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:ps-4 [&_ul]:text-sm"
          key={index}
        >
          {group}
        </div>
      ))}
    </div>
  );
}
