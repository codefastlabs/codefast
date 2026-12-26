import { createSiteConsent } from "@internal/docs-shell/consent";
import { packageSite } from "@internal/docs-shell/site-config";

import { resolveInitialConsent } from "#resolve-initial-consent";

/**
 * What the shell knows about theme.codefastlabs.com.
 */
export const siteConfig = packageSite("theme");

/**
 * The site's one consent runtime over the shared consent cookie.
 */
export const siteConsent = createSiteConsent({ resolveInitialConsent: () => resolveInitialConsent() });
