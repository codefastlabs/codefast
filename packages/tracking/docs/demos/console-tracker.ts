import type { Destination } from "@codefast/tracking";
import { createClientTracker, createCookieAnonymousId } from "@codefast/tracking";

import { consentRuntime } from "./basic-consent";
import { catalog } from "./event-catalog";

const consoleDestination: Destination = {
  name: "console",
  async send(event) {
    console.log("sent", event.name, event.properties);
  },
};

const anonymousId = createCookieAnonymousId({ cookieName: "tutorial-anon-id" });

export const tracker = createClientTracker({
  anonymousId: anonymousId.getOrCreate,
  catalog,
  destinations: [consoleDestination],
  getConsent: consentRuntime.getEffectiveConsent,
});
