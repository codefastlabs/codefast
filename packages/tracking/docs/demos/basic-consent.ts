import { createConsentRuntime, defineConsentConfig, STRICTEST_INITIAL_CONSENT } from "@codefast/tracking";

export const consentConfig = defineConsentConfig({
  policyVersion: "1",
  requestedCategories: ["analytics"],
  storageKey: "tutorial-consent",
});

export const consentRuntime = createConsentRuntime({
  config: consentConfig,
  // Everyone must opt in for now; a server function that knows the region replaces this later.
  resolveInitialConsent: async () => STRICTEST_INITIAL_CONSENT,
});
