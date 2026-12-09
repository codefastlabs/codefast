import { createSiteConsent } from "@internal/docs-shell/consent";
import type { SiteConfig } from "@internal/docs-shell/site-config";

import { resolveInitialConsent } from "#resolve-initial-consent";

/**
 * What the shell knows about codefastlabs.com.
 */
export const siteConfig: SiteConfig = {
  contentPath: "apps/hub/docs",
  githubFiles: [],
  id: "hub",
  ref: import.meta.env.VITE_RELEASE_REF ?? "main",
  tabs: [
    { label: "Home", url: "/" },
    { label: "Privacy", url: "/privacy" },
  ],
};

/**
 * The site's one consent runtime over the shared consent cookie.
 */
export const siteConsent = createSiteConsent({ resolveInitialConsent: () => resolveInitialConsent() });
