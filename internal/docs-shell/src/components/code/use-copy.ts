import { useEffect, useState } from "react";

/**
 * How a copy went, for as long as it is shown; `idle` before the first copy and after each.
 *
 * @since 0.0.1
 */
export type CopyState = "copied" | "failed" | "idle";

/**
 * What {@link useCopy} returns.
 *
 * @since 0.0.1
 */
export interface UseCopyResult {
  /** Runs `write` at once, inside the press that asked for it, and shows how it went. */
  readonly copy: (write: () => Promise<void>) => void;
  readonly state: CopyState;
}

const SHOWN_FOR_MS = 2000;

/**
 * Copies and keeps the outcome for two seconds, for a button to show and its live region to say.
 *
 * @since 0.0.1
 */
export function useCopy(): UseCopyResult {
  const [state, setState] = useState<CopyState>("idle");

  useEffect(() => {
    if (state === "idle") {
      return;
    }

    const timer = setTimeout(() => {
      setState("idle");
    }, SHOWN_FOR_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [state]);

  function copy(write: () => Promise<void>): void {
    // Idle first: a live region says only what changes, so a second copy in a row would be silent.
    setState("idle");
    Promise.try(write).then(
      () => {
        setState("copied");
      },
      () => {
        setState("failed");
      },
    );
  }

  return { copy, state };
}
