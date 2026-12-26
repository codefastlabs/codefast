// Only this file needs it, so a server component can still render the parts that hold no state, such as a tooltip.
"use client";

import type { ReactNode } from "react";
import { useLayoutEffect, useState } from "react";

interface AfterMountProps {
  readonly children: ReactNode;
}

/**
 * Puts a layer into the page right after what it stands in, before the browser draws either.
 *
 * @remarks
 * Radix puts layers that open together into the page from the inside out, which leaves the inner one under the other.
 *
 * @since 0.19.0
 */
function AfterMount({ children }: AfterMountProps): ReactNode {
  const [isMounted, setIsMounted] = useState(false);

  useLayoutEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- A second commit is what puts the layer after the first.
    setIsMounted(true);
  }, []);

  return isMounted ? children : null;
}

export { AfterMount };
