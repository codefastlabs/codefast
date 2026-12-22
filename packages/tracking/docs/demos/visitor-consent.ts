import { resolveInitialConsentFromRequest } from "@codefast/tracking/adapters/tanstack-start";
import { createServerFn } from "@tanstack/react-start";

export const resolveVisitorConsent = createServerFn({ method: "GET" }).handler(() =>
  resolveInitialConsentFromRequest({ requestedCategories: ["analytics"] }),
);
