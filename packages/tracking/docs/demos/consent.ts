// #region runtime
import { defineConsentConfig } from "@codefast/tracking";
import { createConsentRuntime } from "@codefast/tracking/client/consent-runtime";
// #endregion
// #region anonymous-id
import { createServerPersistedAnonymousId } from "@codefast/tracking/client/server-persisted-anonymous-id";

import { ANONYMOUS_ID_COOKIE, clearAnonymousIdCookie, persistAnonymousIdCookie } from "./anonymous-id";
// #endregion
// #region runtime
import { resolveVisitorConsent } from "./visitor-consent";

export const consentConfig = defineConsentConfig({
  policyVersion: "2026-01", // a new version asks everyone again
  requestedCategories: ["analytics"],
  storageKey: "my-app-consent",
});

export const consentRuntime = createConsentRuntime({
  config: consentConfig,
  initialConsentSessionStorageKey: "my-app-initial-consent",
  resolveInitialConsent: () => resolveVisitorConsent(),
});
// #endregion

// #region anonymous-id
export const anonymousId = createServerPersistedAnonymousId({
  clearOnServer: () => clearAnonymousIdCookie(),
  cookieName: ANONYMOUS_ID_COOKIE,
  persist: (id) => persistAnonymousIdCookie({ data: { id } }),
});
// #endregion
