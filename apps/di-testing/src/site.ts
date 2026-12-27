import { createSiteConsent } from "@internal/docs-shell/privacy/consent";
import { packageSite } from "@internal/docs-shell/site/site-config";

import { resolveInitialConsent } from "#resolve-initial-consent";

/**
 * What the shell knows about di-testing.codefastlabs.com.
 */
export const siteConfig = packageSite("di-testing");

/**
 * The site's one consent runtime over the shared consent cookie.
 */
export const siteConsent = createSiteConsent({ resolveInitialConsent: () => resolveInitialConsent() });
