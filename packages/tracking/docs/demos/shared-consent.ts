import { createConsentRuntime, createCookieConsentStorage, defineConsentConfig } from "@codefast/tracking";

import { resolveVisitorConsent } from "./visitor-consent";

export const consentConfig = defineConsentConfig({
  maxDecisionAgeDays: 180,
  policyVersion: "2026-01",
  requestedCategories: ["analytics"],
  storageKey: "my-app-consent",
});

export const consentRuntime = createConsentRuntime({
  config: consentConfig,
  initialConsentSessionStorageKey: "my-app-initial-consent",
  resolveInitialConsent: () => resolveVisitorConsent(),
  storage: createCookieConsentStorage({
    cookieName: "my-app-consent",
    domain: "example.com",
    legacyLocalStorageKey: "my-app-consent",
    maxAgeDays: 180,
  }),
});
