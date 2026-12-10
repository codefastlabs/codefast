import packageJson from "@codefast/di/package.json" with { type: "json" };
import { createSiteConsent } from "@internal/docs-shell/consent";
import type { SiteConfig } from "@internal/docs-shell/site-config";

import { resolveInitialConsent } from "#resolve-initial-consent";

/**
 * What the shell knows about di.codefastlabs.com.
 */
export const siteConfig: SiteConfig = {
  contentPath: "packages/di/docs",
  githubFiles: [
    { kind: "readme", path: "packages/di/README.md" },
    { kind: "decisions", path: "packages/di/DECISIONS.md" },
    { kind: "architecture", path: "packages/di/ARCHITECTURE.md" },
    { kind: "spec", path: "packages/di/spec" },
    { kind: "changelog", path: "packages/di/CHANGELOG.md" },
  ],
  id: "di",
  ref: import.meta.env.VITE_RELEASE_REF ?? "main",
  tabs: [
    { label: "Overview", url: "/" },
    { label: "Guides", section: "/guides", url: "/guides" },
    { label: "Examples", section: "/examples", url: "/examples" },
    { label: "API", section: "/api", url: "/api" },
  ],
  version: packageJson.version,
};

/**
 * The site's one consent runtime over the shared consent cookie.
 */
export const siteConsent = createSiteConsent({ resolveInitialConsent: () => resolveInitialConsent() });
