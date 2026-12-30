import { createClientTracker } from "@codefast/tracking/client/create-client-tracker";
import { createGoogleAnalyticsDestination } from "@codefast/tracking/destinations/google-analytics";

import { consentRuntime } from "./consent";
import { catalog } from "./event-catalog";

export const tracker = createClientTracker({
  // Google's tag keeps an id of its own, so this destination reads none of yours.
  anonymousId: () => "",
  catalog,
  destinations: [createGoogleAnalyticsDestination()],
  getConsent: consentRuntime.getEffectiveConsent,
});
