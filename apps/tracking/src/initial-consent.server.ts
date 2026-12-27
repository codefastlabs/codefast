import type { InitialConsent } from "@codefast/tracking";
import { resolveInitialConsentFromRequest } from "@codefast/tracking/adapters/tanstack-start";
import { CONSENT_CONFIG } from "@internal/docs-shell/privacy/preferences";

/**
 * The visitor's region default, from the request's geo header; server only.
 */
export function initialConsentFromRequest(): InitialConsent {
  return resolveInitialConsentFromRequest({ requestedCategories: CONSENT_CONFIG.requestedCategories });
}
