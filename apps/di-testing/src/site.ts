import packageJson from "@codefast/di-testing/package.json" with { type: "json" };
import { createSiteConsent } from "@internal/docs-shell/consent";
import type { SiteConfig } from "@internal/docs-shell/site-config";

import { resolveInitialConsent } from "#resolve-initial-consent";

/**
 * What the shell knows about di-testing.codefastlabs.com.
 */
export const siteConfig: SiteConfig = {
  contentPath: "packages/di-testing/docs",
  githubFiles: [
    { kind: "readme", path: "packages/di-testing/README.md" },
    { kind: "decisions", path: "packages/di-testing/DECISIONS.md" },
    { kind: "changelog", path: "packages/di-testing/CHANGELOG.md" },
  ],
  id: "di-testing",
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
