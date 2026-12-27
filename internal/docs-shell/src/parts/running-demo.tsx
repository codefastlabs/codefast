import type { DemoComponentProps } from "@internal/docs-content/manifest";
import { Hydrate } from "@tanstack/react-start";
import { visible } from "@tanstack/react-start/hydration";
import type { JSX, ReactNode } from "react";
import { use } from "react";

import { demoModule } from "#data/page-loader";

/**
 * Props for {@link RunningDemo}: the demo's name, and what the demo itself is handed.
 *
 * @since 0.0.3
 */
export interface RunningDemoProps extends DemoComponentProps {
  readonly name: string;
}

/**
 * The component a demo exports, read from its chunk, which the route's loader or the caller has started.
 *
 * @since 0.0.3
 */
export function RunningDemo({ name, ...props }: RunningDemoProps): JSX.Element {
  const { default: Component } = use(demoModule(name));

  return <Component {...props} />;
}

/**
 * Keeps the server's HTML of `children` until it scrolls into view, then hydrates it
 * ([decision](../../DECISIONS.md#demos-hydrate-when-they-scroll-into-view)).
 *
 * @since 0.0.3
 */
export function HydrateOnView({ children }: { readonly children: ReactNode }): JSX.Element {
  // `split={false}`: the demo's chunk is on its way already, so there is nothing left to split off.
  return (
    <Hydrate split={false} when={visible()}>
      {children}
    </Hydrate>
  );
}
