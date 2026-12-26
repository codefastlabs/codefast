import type { AppearanceStorage } from "@codefast/theme";
import type { ConsentConfig } from "@codefast/tracking";
import type { CookieConsentStorageOptions } from "@codefast/tracking/client/cookie-consent-storage";

/**
 * The registrable domain every site shares; preference cookies are scoped to it wherever the host allows.
 *
 * @since 0.0.1
 */
export const SHARED_COOKIE_DOMAIN = "codefastlabs.com";

/**
 * How long the appearance cookie lives: the longest lifetime browsers keep.
 *
 * @since 0.0.1
 */
export const APPEARANCE_MAX_AGE_DAYS = 400;

/**
 * How long a consent decision holds, a grant and a refusal alike, counted from when it was made.
 *
 * @since 0.0.1
 */
export const CONSENT_MAX_AGE_DAYS = 180;

/**
 * The appearance cookie every site reads before paint; `ui-appearance` is the key the previous site kept it under.
 *
 * @since 0.0.1
 */
export const APPEARANCE_STORAGE: AppearanceStorage = {
  domain: SHARED_COOKIE_DOMAIN,
  legacyLocalStorageKey: "ui-appearance",
  maxAgeDays: APPEARANCE_MAX_AGE_DAYS,
  name: "codefast-appearance",
  type: "cookie",
};

/**
 * Where the consent record lives: one cookie across every site, read before the previous site's key.
 *
 * @since 0.0.1
 */
export const CONSENT_STORAGE_OPTIONS: CookieConsentStorageOptions = {
  cookieName: "codefast-consent",
  domain: SHARED_COOKIE_DOMAIN,
  legacyLocalStorageKey: "codefast-ui-consent",
  maxAgeDays: CONSENT_MAX_AGE_DAYS,
};

/**
 * The consent contract every site shares: first-party analytics only, so `ads` is never requested.
 *
 * @remarks
 * Bump `policyVersion` for a new purpose, controller or analytics vendor (everyone is asked again); a wording change asks
 * no one. Typed, not built with `defineConsentConfig`, so that Node can load this module from source.
 *
 * @since 0.0.1
 */
export const CONSENT_CONFIG: ConsentConfig = {
  maxDecisionAgeDays: CONSENT_MAX_AGE_DAYS,
  policyVersion: "1",
  requestedCategories: ["analytics"],
  storageKey: CONSENT_STORAGE_OPTIONS.cookieName,
};

/**
 * The `sessionStorage` key caching the visitor's resolved region default for the session.
 *
 * @since 0.0.1
 */
export const INITIAL_CONSENT_SESSION_KEY = "codefast-initial-consent";

/**
 * The `sessionStorage` key marking that this session already asked the server to re-set the preference cookies.
 *
 * @since 0.0.1
 */
export const PREFERENCE_REISSUE_SESSION_KEY = "codefast-preferences-reissued";

/**
 * The `localStorage` key holding the package manager the install tabs show.
 *
 * @since 0.0.1
 */
export const PACKAGE_MANAGER_STORAGE_KEY = "codefast-package-manager";

/**
 * The same-origin route that re-sets the preference cookies from a server response, so Safari keeps them.
 *
 * @since 0.0.1
 */
export const PREFERENCES_ROUTE = "/api/preferences";
