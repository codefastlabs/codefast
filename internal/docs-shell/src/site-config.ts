/**
 * The id of a Codefast site: the hub or a published package's subdomain.
 */
export type SiteId = "cli" | "di" | "di-testing" | "hub" | "theme" | "tracking" | "tv" | "typescript-config" | "ui";

/**
 * One entry of the site directory the switcher, footer, 404 and hub home list.
 */
export interface SiteEntry {
  readonly description: string;
  readonly id: SiteId;
  /** Whether the site is deployed; links to a planned site go to its package on GitHub, and search skips it. */
  readonly live: boolean;
  /** The npm name, for package sites. */
  readonly packageName?: string | undefined;
  /** The production origin, such as `https://ui.codefastlabs.com`. */
  readonly url: string;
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
 * Dấu, the hub's external sibling site.
 */
export const DAU_URL = "https://dau.codefastlabs.com";

/**
 * Every Codefast site, hub first, then the packages in the switcher's order.
 */
export const SITES: ReadonlyArray<SiteEntry> = [
  {
    description: "Open-source TypeScript packages from Codefast Labs.",
    id: "hub",
    live: true,
    url: "https://codefastlabs.com",
  },
  {
    description: "Accessible React components on Radix UI and Tailwind CSS.",
    id: "ui",
    live: true,
    packageName: "@codefast/ui",
    url: "https://ui.codefastlabs.com",
  },
  {
    description: "Variant styling with Tailwind class merging.",
    id: "tv",
    live: false,
    packageName: "@codefast/tv",
    url: "https://tv.codefastlabs.com",
  },
  {
    description: "Dependency injection with typed tokens and scopes.",
    id: "di",
    live: false,
    packageName: "@codefast/di",
    url: "https://di.codefastlabs.com",
  },
  {
    description: "An auto-mocking test bed for @codefast/di.",
    id: "di-testing",
    live: false,
    packageName: "@codefast/di-testing",
    url: "https://di-testing.codefastlabs.com",
  },
  {
    description: "Light, dark and automatic appearance with no flash.",
    id: "theme",
    live: false,
    packageName: "@codefast/theme",
    url: "https://theme.codefastlabs.com",
  },
  {
    description: "Type-safe, consent-first event tracking.",
    id: "tracking",
    live: false,
    packageName: "@codefast/tracking",
    url: "https://tracking.codefastlabs.com",
  },
  {
    description: "Monorepo tooling: exports, audits and releases.",
    id: "cli",
    live: false,
    packageName: "@codefast/cli",
    url: "https://cli.codefastlabs.com",
  },
  {
    description: "Shared TypeScript 7 presets.",
    id: "typescript-config",
    live: false,
    packageName: "@codefast/typescript-config",
    url: "https://typescript-config.codefastlabs.com",
  },
];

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
 * Where a link to a site goes: the site itself once it is live, its package folder on GitHub until then.
 */
export function siteHref(id: SiteId): string {
  return siteEntry(id).live ? siteOrigin(id) : `${GITHUB_REPOSITORY}/tree/main/packages/${id}`;
}
