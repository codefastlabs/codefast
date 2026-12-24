import { useSyncExternalStore } from "react";

let isOpen = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Opens or closes the command palette from any shell part (header button, 404 page, keyboard shortcut).
 *
 * @since 0.0.1
 */
export function setCommandPaletteOpen(open: boolean): void {
  isOpen = open;
  emit();
}

/**
 * Opens the command palette when it is closed and closes it when it is open, as ⌘K does.
 *
 * @since 0.0.1
 */
export function toggleCommandPalette(): void {
  setCommandPaletteOpen(!isOpen);
}

/**
 * Reads whether the command palette is open.
 *
 * @since 0.0.1
 */
export function useCommandPaletteOpen(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    () => isOpen,
    () => false,
  );
}
