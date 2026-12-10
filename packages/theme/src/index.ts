/**
 * \@codefast/theme
 *
 * React 19 appearance management, with vocabulary following Apple's Human Interface
 * Guidelines: **appearance** is the user's preference (light / dark / automatic),
 * **color scheme** is the resolved light-or-dark value actually applied. Client-side
 * `localStorage` or shared-cookie persistence, SSR-safe `automatic` resolution, cross-tab sync,
 * optimistic updates.
 *
 * - **Root** (this module): `AppearanceProvider`, `useAppearance`, `AppearanceScript`, `resolveColorScheme`, types, defaults.
 * - **`@codefast/theme/color-scheme` / `@codefast/theme/dom`**: `getSystemColorScheme`, `applyColorScheme`, `suppressTransitions`.
 * - **`@codefast/theme/appearance-context`**: `AppearanceContext`, which carries an `AppearanceStore`, for custom wiring.
 */

// Types & Values
export type { Appearance, AppearanceState, ColorScheme } from "#appearance";
export { appearances, isAppearance } from "#appearance";

// Storage
export type { AppearanceStorage } from "#appearance-storage";

// Constants
export { DEFAULT_APPEARANCE, DEFAULT_COLOR_SCHEME } from "#constants";

// Provider & Hook (use `@codefast/theme/appearance-context` for `AppearanceContext`)
export type { AppearanceStore } from "#appearance-store";
export { AppearanceProvider } from "#appearance-provider";
export type { AppearanceProviderProps } from "#appearance-provider";
export { useAppearance } from "#use-appearance";

// Script (FOUC prevention)
export { AppearanceScript } from "#appearance-script";
export type { AppearanceScriptProps } from "#appearance-script";

// Resolution: `getSystemColorScheme` lives under `@codefast/theme/color-scheme`
export { resolveColorScheme } from "#color-scheme";
