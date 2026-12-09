import type { Context } from "react";
import { createContext } from "react";

import type { AppearanceStore } from "#appearance-store";

// ── Context ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * React context that carries an {@link AppearanceStore} from `AppearanceProvider` to `useAppearance`.
 *
 * @remarks The value is a store that never changes; read the state through `useAppearance`, which subscribes to it.
 *
 * @since 0.5.0-canary.2
 */
export const AppearanceContext: Context<null | AppearanceStore> = createContext<null | AppearanceStore>(null);
