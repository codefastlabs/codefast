import { use, useSyncExternalStore } from "react";

import type { AppearanceState } from "#appearance";
import { AppearanceContext } from "#appearance-context";

// ── Hook ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Hook that subscribes to the appearance state of the nearest `AppearanceProvider`.
 *
 * @remarks During hydration it returns what the server rendered, then the visitor's state, so hydration never
 * mismatches and only the components that call it re-render.
 *
 * @returns Appearance state with `appearance`, `colorScheme`, `setAppearance`, and `isPending`
 * @throws Error if called outside of AppearanceProvider
 *
 * @example
 * ```tsx
 * function AppearanceToggle() {
 *   const { appearance, setAppearance, isPending } = useAppearance();
 *
 *   return (
 *     <button
 *       onClick={() => setAppearance(appearance === 'dark' ? 'light' : 'dark')}
 *       disabled={isPending}
 *     >
 *       {appearance}
 *     </button>
 *   );
 * }
 * ```
 *
 * @since 0.5.0-canary.2
 */
export function useAppearance(): AppearanceState {
  const store = use(AppearanceContext);

  if (!store) {
    throw new Error("useAppearance must be used within an AppearanceProvider");
  }

  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}
