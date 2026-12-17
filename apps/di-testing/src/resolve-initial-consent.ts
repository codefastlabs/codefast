import { createServerFn } from "@tanstack/react-start";

import { initialConsentFromRequest } from "#initial-consent.server";

/**
 * Resolves the visitor's region default per request: prerendered HTML is shared, so it can never carry it.
 */
export const resolveInitialConsent = createServerFn({ method: "GET" }).handler(() => initialConsentFromRequest());
