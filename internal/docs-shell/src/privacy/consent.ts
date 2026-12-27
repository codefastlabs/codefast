import type { InitialConsent } from "@codefast/tracking";
import type { ConsentRuntime } from "@codefast/tracking/client/consent-runtime";
import { createConsentRuntime } from "@codefast/tracking/client/consent-runtime";
import { createCookieConsentStorage } from "@codefast/tracking/client/cookie-consent-storage";

import { CONSENT_CONFIG, CONSENT_STORAGE_OPTIONS, INITIAL_CONSENT_SESSION_KEY } from "#privacy/preferences";

/**
 * Options for {@link createSiteConsent}.
 *
 * @since 0.0.1
 */
export interface SiteConsentOptions {
  /** The site's server function that resolves the visitor's region default from the request. */
  readonly resolveInitialConsent: () => Promise<InitialConsent>;
}

/**
 * Creates a site's one consent runtime over the shared consent cookie; create it once at module scope.
 *
 * @since 0.0.1
 */
export function createSiteConsent(options: SiteConsentOptions): ConsentRuntime {
  return createConsentRuntime({
    config: CONSENT_CONFIG,
    initialConsentSessionStorageKey: INITIAL_CONSENT_SESSION_KEY,
    resolveInitialConsent: options.resolveInitialConsent,
    storage: createCookieConsentStorage(CONSENT_STORAGE_OPTIONS),
  });
}
