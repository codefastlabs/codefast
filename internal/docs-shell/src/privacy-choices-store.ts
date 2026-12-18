import { useSyncExternalStore } from "react";

let isOpen = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Opens or closes the privacy choices banner from any shell part (footer, menu sheet).
 *
 * @since 0.0.1
 */
export function setPrivacyChoicesOpen(open: boolean): void {
  isOpen = open;
  emit();
}

/**
 * Reads whether the visitor asked to review their privacy choices.
 *
 * @since 0.0.1
 */
export function usePrivacyChoicesOpen(): boolean {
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
