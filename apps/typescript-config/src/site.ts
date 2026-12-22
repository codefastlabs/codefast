import { createSiteConsent } from "@internal/docs-shell/consent";
import { packageFacts } from "@internal/docs-shell/site-config";
import type { SiteConfig } from "@internal/docs-shell/site-config";

import { resolveInitialConsent } from "#resolve-initial-consent";

/**
 * What the shell knows about typescript-config.codefastlabs.com.
 */
export const siteConfig: SiteConfig = {
  contentPath: "packages/typescript-config/docs",
  githubFiles: [
    { kind: "readme", path: "packages/typescript-config/README.md" },
    { kind: "decisions", path: "packages/typescript-config/DECISIONS.md" },
    { kind: "changelog", path: "packages/typescript-config/CHANGELOG.md" },
  ],
  id: "typescript-config",
  ref: import.meta.env.VITE_RELEASE_REF ?? "main",
  tabs: [
    { label: "Overview", url: "/" },
    { label: "Guides", section: "/guides", url: "/guides" },
    { label: "Presets", section: "/presets", url: "/presets" },
  ],
  version: packageFacts("typescript-config").version,
};

/**
 * The site's one consent runtime over the shared consent cookie.
 */
export const siteConsent = createSiteConsent({ resolveInitialConsent: () => resolveInitialConsent() });
