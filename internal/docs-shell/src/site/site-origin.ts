import { languagePath } from "@internal/docs-content/paths";

import type { PackageId } from "#site/package-ids";

/**
 * The id of a Codefast site: the hub or a published package's subdomain.
 *
 * @since 0.0.1
 */
export type SiteId = PackageId | "hub";

/**
 * The origin a site is deployed at in production.
 *
 * @since 0.0.1
 */
export function productionOrigin(id: SiteId): string {
  return id === "hub" ? "https://codefastlabs.com" : `https://${id}.codefastlabs.com`;
}

/**
 * The origin a site is reached at in this build: a `VITE_SITE_URL_<ID>` override (preview builds), else production.
 *
 * @remarks
 * `env` is Vite's env: `import.meta.env` in the site, the resolved config's `env` in the build. Both are read from the
 * same variables and `.env` files, so the links between sites and the files written after prerendering agree on one
 * origin. Canonical links always name the production origin.
 *
 * @since 0.0.1
 */
export function resolveSiteOrigin(id: SiteId, env: Readonly<Record<string, unknown>>): string {
  const override = env[`VITE_SITE_URL_${id.toUpperCase().replaceAll("-", "_")}`];

  return typeof override === "string" && override !== "" ? override.replace(/\/$/, "") : productionOrigin(id);
}

/**
 * The address of a page of a site at `origin`, in one of the languages that the site ships.
 *
 * @since 0.0.4
 */
export function pageAddress(origin: string, path: string, language: string): string {
  const address = languagePath(language, path);

  return `${origin}${address === "/" ? "" : address}`;
}
