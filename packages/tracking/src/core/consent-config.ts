import type { ConsentCategory } from "#core/consent";

/**
 * The consent constants every surface must agree on. The React hooks, the client
 * tracker gate, and the pre-hydration tag bootstrap all accept this object, so the
 * cross-surface "must match" contracts hold by construction instead of by hand-threading
 * the same strings through every call site.
 *
 * @since 0.5.0-canary.6
 */
export interface ConsentConfig {
  /**
   * Days a stored decision stays valid, counted from its `timestamp` — an older grant or refusal reads as no decision,
   * so the visitor is asked again. Omit for no time-based expiry.
   */
  maxDecisionAgeDays?: number | undefined;
  /** Bumping re-prompts every visitor — a stored decision under any other version is ignored. */
  policyVersion: string;
  /** Purposes the app's prompt asks about — `grantAll` and opt-out defaults grant exactly these. */
  requestedCategories: ReadonlyArray<ConsentCategory>;
  /**
   * Persistence key for the visitor's `ConsentRecord` — the `localStorage` key of the default runtime storage and of
   * the gtag bootstrap's synchronous read.
   */
  storageKey: string;
}

/**
 * Identity helper for declaring the config with inference — `defineEventCatalog`'s consent twin.
 *
 * @since 0.5.0-canary.6
 */
export function defineConsentConfig<Config extends ConsentConfig>(config: Config): Config {
  return config;
}
