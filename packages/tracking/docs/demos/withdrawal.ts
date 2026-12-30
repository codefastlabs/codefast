import { createConsentWithdrawalHandler } from "@codefast/tracking/client/consent-withdrawal";

import { anonymousId } from "./consent";
import { tracker } from "./tracking";

export const forgetVisitor = createConsentWithdrawalHandler({
  clearAnonymousId: () => {
    const id = anonymousId.current();

    // Let each destination forget the visitor before the id itself goes.
    if (id !== undefined) {
      tracker.erase(id);
    }

    anonymousId.clear();
  },
});
