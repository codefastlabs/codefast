import packageJson from "@codefast/ui/package.json" with { type: "json" };
import { createSiteConsent } from "@internal/docs-shell/consent";
import type { SiteConfig } from "@internal/docs-shell/site-config";

import { resolveInitialConsent } from "#resolve-initial-consent";

/**
 * What the shell knows about ui.codefastlabs.com.
 */
export const siteConfig: SiteConfig = {
  contentPath: "packages/ui/docs",
  githubFiles: [
    { kind: "readme", path: "packages/ui/README.md" },
    { kind: "decisions", path: "packages/ui/DECISIONS.md" },
    { kind: "changelog", path: "packages/ui/CHANGELOG.md" },
  ],
  id: "ui",
  ref: import.meta.env.VITE_RELEASE_REF ?? "main",
  tabs: [
    { label: "Overview", url: "/" },
    { label: "Guides", section: "/guides", url: "/guides/how-to/confirm-a-destructive-action" },
    { label: "Components", section: "/components", url: "/components" },
    { label: "API", section: "/api", url: "/api" },
  ],
  version: packageJson.version,
};

/**
 * The site's one consent runtime over the shared consent cookie.
 */
export const siteConsent = createSiteConsent({ resolveInitialConsent: () => resolveInitialConsent() });
