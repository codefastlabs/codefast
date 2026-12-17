import packageJson from "@codefast/tv/package.json" with { type: "json" };
import { createSiteConsent } from "@internal/docs-shell/consent";
import type { SiteConfig } from "@internal/docs-shell/site-config";

import { resolveInitialConsent } from "#resolve-initial-consent";

/**
 * What the shell knows about tv.codefastlabs.com.
 */
export const siteConfig: SiteConfig = {
  contentPath: "packages/tv/docs",
  githubFiles: [
    { kind: "readme", path: "packages/tv/README.md" },
    { kind: "decisions", path: "packages/tv/DECISIONS.md" },
    { kind: "architecture", path: "packages/tv/ARCHITECTURE.md" },
    { kind: "changelog", path: "packages/tv/CHANGELOG.md" },
  ],
  id: "tv",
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
