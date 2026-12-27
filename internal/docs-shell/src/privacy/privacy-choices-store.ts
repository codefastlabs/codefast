import { createValueStore } from "#lib/value-store";

const isOpen = createValueStore(false);

/**
 * Opens or closes the privacy choices banner from any shell part (footer, menu sheet).
 *
 * @since 0.0.1
 */
export function setPrivacyChoicesOpen(open: boolean): void {
  isOpen.set(open);
}

/**
 * Reads whether the visitor asked to review their privacy choices.
 *
 * @since 0.0.1
 */
export function usePrivacyChoicesOpen(): boolean {
  return isOpen.useValue();
}
