import type { ConsentDecision } from "@codefast/tracking";
import { createConsentWithdrawalHandler } from "@codefast/tracking/client/consent-withdrawal";
import { clearGoogleAnalyticsCookies } from "@codefast/tracking/destinations/google-analytics";

import { anonymousId } from "./consent";
import { tracker } from "./tracking";

const clearIdentifiers = createConsentWithdrawalHandler({
  clearAnonymousId: () => {
    const id = anonymousId.current();

    // Let each destination forget the visitor before the id itself goes.
    if (id !== undefined) {
      tracker.erase(id);
    }

    anonymousId.clear();
  },
  clearGoogleAnalyticsCookies,
});

export function forgetVisitor(decision: ConsentDecision): void {
  clearIdentifiers(decision);
}
