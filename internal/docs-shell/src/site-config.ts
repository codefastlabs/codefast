import { packages } from "virtual:docs-shell/packages";

import type { PackageId } from "#package-ids";
import { PACKAGE_IDS } from "#package-ids";

/**
 * The id of a Codefast site: the hub or a published package's subdomain.
 */
export type SiteId = PackageId | "hub";

/**
 * One entry of the site directory the switcher, footer, 404 and hub home list.
 */
export interface SiteEntry {
  /** For a package, its `package.json#description`, verbatim. */
  readonly description: string;
  readonly id: SiteId;
  /** Whether the site is deployed; links to a planned site go to its package on GitHub, and search skips it. */
  readonly live: boolean;
  /** The two-character tile the package menu draws beside a package. */
  readonly monogram?: string | undefined;
  /** The short name the shell shows: the package's folder name (`ui`), or `codefastlabs.com` for the hub. */
  readonly name: string;
  /** The npm name, for package sites. */
  readonly packageName?: string | undefined;
  /** The production origin, such as `https://ui.codefastlabs.com`. */
  readonly url: string;
  /** For a package, its `package.json#version`. */
  readonly version?: string | undefined;
}

/**
 * A tab in a package site's package bar.
 */
export interface SiteTab {
  readonly label: string;
  /** The path prefix the tab is current for, when it differs from `url`; `/` matches only the home page. */
  readonly section?: string | undefined;
  /** The URL path the tab opens. */
  readonly url: string;
}

/**
 * Whether `tab` is current at `pathname`: its section and everything under it.
 */
export function isTabCurrent(tab: SiteTab, pathname: string): boolean {
  const section = (tab.section ?? tab.url).replace(/\/$/, "");

  return section === "" ? pathname === "/" : pathname === section || pathname.startsWith(`${section}/`);
}

/**
 * The package records the "On GitHub" block can link to; `spec` is a folder, the rest are files.
 */
export type GithubFileKind = "architecture" | "changelog" | "decisions" | "readme" | "spec";

/**
 * A package record the "On GitHub" block links to, at the deployed release tag.
 */
export interface GithubFile {
  readonly kind: GithubFileKind;
  /** Path from the repository root. */
  readonly path: string;
}

/**
 * Everything a site tells the shell about itself.
 */
export interface SiteConfig {
  /** Folder of the site's authored pages, from the repository root, for "Edit on GitHub". */
  readonly contentPath: string;
  /** Files the "On GitHub" block links to; a package lists only the ones it has. */
  readonly githubFiles: ReadonlyArray<GithubFile>;
  readonly id: SiteId;
  /** The git ref GitHub links point at: the release tag the site was built from, or `main`. */
  readonly ref: string;
  /** Tabs of the package bar; the hub's sit in the org bar. */
  readonly tabs: ReadonlyArray<SiteTab>;
  /** The package version the site documents, for the version badge. */
  readonly version?: string | undefined;
}

/**
 * The repository every GitHub link points into.
 */
export const GITHUB_REPOSITORY = "https://github.com/codefastlabs/codefast";

/**
 * Dấu, the hub's external sibling app.
 */
export const DAU_URL = "https://dau.codefastlabs.com";

/**
 * What the package menu says Dấu is.
 */
export const DAU_DESCRIPTION = "Vietnamese input for macOS";

/**
 * The shell's own facts about each package site: its menu tile and whether it is deployed. Its description and version
 * come from the package's `package.json`, never from here.
 */
const PACKAGE_SITES: Readonly<Record<PackageId, { readonly live: boolean; readonly monogram: string }>> = {
  cli: { live: false, monogram: ">_" },
  di: { live: false, monogram: "di" },
  "di-testing": { live: false, monogram: "dt" },
  theme: { live: false, monogram: "th" },
  tracking: { live: false, monogram: "tr" },
  tv: { live: false, monogram: "tv" },
  "typescript-config": { live: false, monogram: "ts" },
  ui: { live: true, monogram: "ui" },
};

function packageEntry(id: PackageId): SiteEntry {
  const metadata = packages[id];

  if (metadata === undefined) {
    throw new Error(`No package.json metadata for "${id}"; is the docs-shell Vite plugin loaded?`);
  }

  return {
    description: metadata.description,
    id,
    live: PACKAGE_SITES[id].live,
    monogram: PACKAGE_SITES[id].monogram,
    name: id,
    packageName: `@codefast/${id}`,
    url: `https://${id}.codefastlabs.com`,
    version: metadata.version,
  };
}

/**
 * Every Codefast site, hub first, then the packages in the switcher's order.
 */
export const SITES: ReadonlyArray<SiteEntry> = [
  {
    description: "Open-source TypeScript packages from Codefast Labs.",
    id: "hub",
    live: true,
    name: "codefastlabs.com",
    url: "https://codefastlabs.com",
  },
  ...PACKAGE_IDS.map(packageEntry),
];

/**
 * The package sites, in the switcher's order.
 */
export const PACKAGE_ENTRIES: ReadonlyArray<SiteEntry> = SITES.filter((site) => site.packageName !== undefined);

/**
 * Finds a site in the directory.
 */
export function siteEntry(id: SiteId): SiteEntry {
  const entry = SITES.find((candidate) => candidate.id === id);

  if (!entry) {
    throw new Error(`Unknown site "${id}"`);
  }

  return entry;
}

/**
 * The origin a site is reached at in this build: a `VITE_SITE_URL_<ID>` override (preview builds), else production.
 */
export function siteOrigin(id: SiteId): string {
  const override = import.meta.env[`VITE_SITE_URL_${id.toUpperCase().replaceAll("-", "_")}`] as unknown;

  return typeof override === "string" && override !== "" ? override.replace(/\/$/, "") : siteEntry(id).url;
}

/**
 * A package's folder on GitHub, on `main`.
 */
export function packageGithubUrl(id: PackageId): string {
  return `${GITHUB_REPOSITORY}/tree/main/packages/${id}`;
}

/**
 * Where a link to a site goes: the site itself once it is live, its package folder on GitHub until then.
 */
export function siteHref(id: SiteId): string {
  return siteEntry(id).live || id === "hub" ? siteOrigin(id) : packageGithubUrl(id);
}

/**
 * The label of a site's search field, ⌘K placeholder and 404 search button.
 */
export function searchLabel(id: SiteId): string {
  return id === "hub" ? "Search every package" : `Search ${siteEntry(id).name} docs`;
}
