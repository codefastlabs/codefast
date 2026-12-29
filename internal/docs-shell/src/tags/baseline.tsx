import type { JSX } from "react";

import { useMessages } from "#messages/context";
import { baselineFloors } from "#site/package-facts";
import { allPackageFacts } from "#site/site-config";

/**
 * What every package shares, one cell each, as hairline-divided tiles.
 *
 * @since 0.0.1
 */
export function Baseline(): JSX.Element {
  const messages = useMessages();

  return (
    <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-px overflow-hidden rounded-xl bg-border ring-1 ring-border">
      {baselineFloors(allPackageFacts(), messages).map((floor) => (
        <div key={floor.label} className="flex flex-col gap-1 bg-background p-4">
          <dt className="text-xs font-medium text-muted-foreground">{floor.label}</dt>
          <dd className="m-0 text-2xl font-semibold tracking-tight">{floor.value}</dd>
          <dd className="m-0 text-sm text-muted-foreground">{floor.note}</dd>
        </div>
      ))}
    </dl>
  );
}
