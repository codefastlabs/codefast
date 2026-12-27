import { createValueStore } from "#lib/value-store";

const isOpen = createValueStore(false);

/**
 * Opens or closes the command palette from any shell part (header button, 404 page, keyboard shortcut).
 *
 * @since 0.0.1
 */
export function setCommandPaletteOpen(open: boolean): void {
  isOpen.set(open);
}

/**
 * Opens the command palette when it is closed and closes it when it is open, as ⌘K does.
 *
 * @since 0.0.1
 */
export function toggleCommandPalette(): void {
  isOpen.set(!isOpen.get());
}

/**
 * Reads whether the command palette is open.
 *
 * @since 0.0.1
 */
export function useCommandPaletteOpen(): boolean {
  return isOpen.useValue();
}
