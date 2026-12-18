import { useSyncExternalStore } from "react";

/**
 * The palette a reader picked on a package home, shared by the tags that show it: `Specimen` picks it, `Setup` imports
 * its theme. `undefined` until a pick, and on the server, so the prerendered page shows the package's default palette.
 */
let picked: string | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function snapshot(): string | undefined {
  return picked;
}

function serverSnapshot(): undefined {
  return undefined;
}

/**
 * Sets the picked palette, or clears it with `undefined` when the page that picked it leaves.
 *
 * @since 0.0.1
 */
export function pickPalette(id: string | undefined): void {
  if (picked === id) {
    return;
  }

  picked = id;

  for (const listener of listeners) {
    listener();
  }
}

/**
 * The palette a reader picked on this page, or `undefined` before a pick.
 *
 * @since 0.0.1
 */
export function usePickedPalette(): string | undefined {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
