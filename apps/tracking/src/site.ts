import packageJson from "@codefast/tracking/package.json" with { type: "json" };
import { createSiteConsent } from "@internal/docs-shell/consent";
import type { SiteConfig } from "@internal/docs-shell/site-config";

import { resolveInitialConsent } from "#resolve-initial-consent";

/**
 * What the shell knows about tracking.codefastlabs.com.
 */
export const siteConfig: SiteConfig = {
  contentPath: "packages/tracking/docs",
  githubFiles: [
    { kind: "readme", path: "packages/tracking/README.md" },
    { kind: "decisions", path: "packages/tracking/DECISIONS.md" },
    { kind: "spec", path: "packages/tracking/spec" },
    { kind: "architecture", path: "packages/tracking/ARCHITECTURE.md" },
    { kind: "changelog", path: "packages/tracking/CHANGELOG.md" },
  ],
  id: "tracking",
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
