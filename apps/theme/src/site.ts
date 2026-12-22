import packageJson from "@codefast/theme/package.json" with { type: "json" };
import { createSiteConsent } from "@internal/docs-shell/consent";
import type { SiteConfig } from "@internal/docs-shell/site-config";

import { resolveInitialConsent } from "#resolve-initial-consent";

/**
 * What the shell knows about theme.codefastlabs.com.
 */
export const siteConfig: SiteConfig = {
  contentPath: "packages/theme/docs",
  githubFiles: [
    { kind: "readme", path: "packages/theme/README.md" },
    { kind: "decisions", path: "packages/theme/DECISIONS.md" },
    { kind: "changelog", path: "packages/theme/CHANGELOG.md" },
  ],
  id: "theme",
  ref: import.meta.env.VITE_RELEASE_REF ?? "main",
  tabs: [
    { label: "Overview", url: "/" },
    { label: "Guides", section: "/guides", url: "/guides" },
    { label: "API", section: "/api", url: "/api" },
  ],
  version: packageJson.version,
};

/**
 * The site's one consent runtime over the shared consent cookie.
 */
export const siteConsent = createSiteConsent({ resolveInitialConsent: () => resolveInitialConsent() });
