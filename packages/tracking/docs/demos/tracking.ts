// #region setup
import { defineEventCatalog } from "@codefast/tracking";
import { createClientTracker } from "@codefast/tracking/client/create-client-tracker";
import { createGoogleAnalyticsDestination } from "@codefast/tracking/destinations/google-analytics";
import { createVercelAnalyticsDestination } from "@codefast/tracking/destinations/vercel-analytics";
import * as z from "zod/mini";

// Your app's consent runtime and anonymous id, created once at startup.
import { anonymousId, consentRuntime } from "./consent";

export const catalog = defineEventCatalog({
  copy_code: { schema: z.object({ name: z.string() }) },
});

export const tracker = createClientTracker({
  anonymousId: anonymousId.getOrCreate,
  catalog,
  destinations: [
    // Cookieless and identifier-free, so it may count without consent where the law allows it.
    createVercelAnalyticsDestination({ consentRequirement: "exempt" }),
    createGoogleAnalyticsDestination(),
  ],
  getConsent: consentRuntime.getEffectiveConsent,
  isExemptionAllowed: () => consentRuntime.initialConsentStore.getSnapshot().initialConsent.mode === "opt-out",
});

export function trackCopy(name: string): void {
  tracker.track("copy_code", { name }); // typed + validated
}
// #endregion
