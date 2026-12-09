import type { JSX, ReactNode } from "react";
import { useEffect, useLayoutEffect, useState } from "react";

import type { Appearance } from "#appearance";
import { isAppearance } from "#appearance";
import { AppearanceContext } from "#appearance-context";
import type { AppearanceStorage } from "#appearance-storage";
import { resolveAppearanceStorage } from "#appearance-storage";
import type { AppearanceStoreOptions } from "#appearance-store";
import { createAppearanceStore } from "#appearance-store";
import { DEFAULT_APPEARANCE, STORAGE_KEY } from "#constants";

// ── Props ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Props for {@link AppearanceProvider}.
 *
 * @since 0.5.0-canary.2
 */
export type AppearanceProviderProps = {
  readonly children: ReactNode;
  /**
   * When true, temporarily suppresses CSS transitions during appearance changes.
   * Prevents jarring color animations when switching appearances.
   * Default: false
   */
  readonly disableTransition?: boolean | undefined;
  /**
   * CSP nonce for inline styles when `disableTransition` is enabled.
   */
  readonly nonce?: string | undefined;
  /**
   * Custom async persistence for appearance changes; replaces the `localStorage` auto-persist.
   */
  readonly persistAppearance?: ((value: Appearance) => Promise<void>) | undefined;
  /**
   * Callback invoked when `persistAppearance` rejects.
   */
  readonly onPersistError?: ((error: unknown, attemptedAppearance: Appearance) => void) | undefined;
  /**
   * Fallback preference when storage has no valid entry — also what SSR renders.
   * Defaults to {@link DEFAULT_APPEARANCE}.
   */
  readonly appearance?: Appearance | undefined;
  /**
   * Where the preference is restored from and persisted; wins over `storageKey`. Pair with `<AppearanceScript>` using
   * the **same storage**. A cookie stays in step across subdomains through the Cookie Store `change` event where it
   * exists and a re-read whenever the page becomes visible; either acts only when the cookie's value differs from the
   * last one this provider saw, so a `persistAppearance` that never writes the cookie is never overridden by it.
   *
   * @remarks Choosing `automatic` deletes the cookie. A cookie deleted while the page is open reads as `automatic`; on a
   * fresh load a missing cookie falls back to {@link AppearanceProviderProps.appearance}, so keep that fallback at
   * `automatic` with cookie storage.
   */
  readonly storage?: AppearanceStorage | undefined;
  /**
   * `localStorage` key the preference is restored from and persisted under, unless `storage` is given.
   * Defaults to {@link STORAGE_KEY}; pair with `<AppearanceScript>` using the **same key**.
   *
   * Changes auto-persist there unless {@link AppearanceProviderProps.persistAppearance} is given, and other tabs follow
   * through the `storage` event.
   */
  readonly storageKey?: string | undefined;
};

// ── Component ────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Provider component that owns the appearance state: persistence, the OS color scheme, optimistic updates and sync
 * across tabs and subdomains.
 *
 * @remarks Its context value is one store for the provider's life, so it never changes after hydration; components that
 * call `useAppearance` subscribe to it, and a lazily hydrated boundary beneath keeps its server HTML.
 *
 * @example
 * ```tsx
 * // In your root layout — pair with <AppearanceScript /> using the same storage key
 * <AppearanceProvider>{children}</AppearanceProvider>
 * ```
 *
 * @since 0.5.0-canary.2
 */
export function AppearanceProvider({
  children,
  disableTransition = false,
  nonce,
  onPersistError,
  persistAppearance,
  storage,
  storageKey = STORAGE_KEY,
  appearance: initialAppearance = DEFAULT_APPEARANCE,
}: AppearanceProviderProps): JSX.Element {
  const resolvedStorage = resolveAppearanceStorage(storage, storageKey);
  const options: AppearanceStoreOptions = {
    disableTransition,
    // Runtime guard against invalid values bypassing TypeScript (e.g. raw API strings)
    fallback: isAppearance(initialAppearance) ? initialAppearance : DEFAULT_APPEARANCE,
    nonce,
    onPersistError,
    persistAppearance,
    storage: resolvedStorage,
  };
  const [store] = useState(() => createAppearanceStore(options));
  // `storage` may be an inline literal, so the connection keys on its primitive fields, never its identity.
  const storageIdentity =
    resolvedStorage.type === "cookie" ? `cookie:${resolvedStorage.name}` : `local-storage:${resolvedStorage.key}`;

  // Before the passive connect below, and before any handler, so both read this render's options.
  useLayoutEffect(() => {
    store.configure(options);
  });

  useEffect(() => store.connect(), [store, storageIdentity]);

  return <AppearanceContext value={store}>{children}</AppearanceContext>;
}
