import packageJson from "@codefast/cli/package.json" with { type: "json" };
import { createSiteConsent } from "@internal/docs-shell/consent";
import type { SiteConfig } from "@internal/docs-shell/site-config";

import { resolveInitialConsent } from "#resolve-initial-consent";

/**
 * What the shell knows about cli.codefastlabs.com.
 */
export const siteConfig: SiteConfig = {
  contentPath: "packages/cli/docs",
  githubFiles: [
    { kind: "readme", path: "packages/cli/README.md" },
    { kind: "decisions", path: "packages/cli/DECISIONS.md" },
    { kind: "architecture", path: "packages/cli/ARCHITECTURE.md" },
    { kind: "changelog", path: "packages/cli/CHANGELOG.md" },
  ],
  id: "cli",
  ref: import.meta.env.VITE_RELEASE_REF ?? "main",
  tabs: [
    { label: "Overview", url: "/" },
    { label: "Guides", section: "/guides", url: "/guides" },
    { label: "Commands", section: "/commands", url: "/commands" },
    { label: "API", section: "/api", url: "/api" },
  ],
  version: packageJson.version,
};

/**
 * The site's one consent runtime over the shared consent cookie.
 */
export const siteConsent = createSiteConsent({ resolveInitialConsent: () => resolveInitialConsent() });
