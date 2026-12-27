import { createValueStore } from "#lib/value-store";

/**
 * The palette a reader picked on a package home, shared by the tags that show it: `Specimen` picks it, `Setup` imports
 * its theme. `undefined` until a pick, and on the server, so the prerendered page shows the package's default palette.
 */
const picked = createValueStore<string | undefined>(undefined);

/**
 * Sets the picked palette, or clears it with `undefined` when the page that picked it leaves.
 *
 * @since 0.0.1
 */
export function pickPalette(id: string | undefined): void {
  picked.set(id);
}

/**
 * The palette a reader picked on this page, or `undefined` before a pick.
 *
 * @since 0.0.1
 */
export function usePickedPalette(): string | undefined {
  return picked.useValue();
}
