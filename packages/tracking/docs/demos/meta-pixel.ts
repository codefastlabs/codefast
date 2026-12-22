import { createMetaDestination } from "@codefast/tracking/destinations/meta";

import { consentRuntime } from "./consent";

declare global {
  interface Window {
    fbq?: (...args: ReadonlyArray<unknown>) => void;
  }
}

export const metaDestination = createMetaDestination({
  // Under a US-style opt-out, Limited Data Use may stand in for an ads grant; under opt-in it never may.
  isLimitedDataUseAllowed: () => consentRuntime.initialConsentStore.getSnapshot().initialConsent.mode === "opt-out",
  transport: ({ dataProcessingOptions, name, properties }) => {
    const { country, options, state } = dataProcessingOptions;

    window.fbq?.("dataProcessingOptions", options, country, state);
    window.fbq?.("trackCustom", name, properties);
  },
});
