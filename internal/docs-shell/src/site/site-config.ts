import { SOURCE_LANGUAGE } from "@internal/docs-content/paths";
import { languages } from "virtual:docs-shell/languages";
import { packages } from "virtual:docs-shell/packages";

import type { SiteLanguage } from "#messages/languages";
import { shipsLanguage } from "#messages/languages";
import type { Messages } from "#messages/table";
import { packageGithubUrl } from "#site/github";
import type { PackageFacts } from "#site/package-facts";
import { factsOf, PACKAGE_SITES } from "#site/package-facts";
import type { PackageId, PackageMetadata, SiteSection } from "#site/package-ids";
import { PACKAGE_IDS } from "#site/package-ids";
import type { SiteId } from "#site/site-origin";
import { pageAddress, productionOrigin, resolveSiteOrigin } from "#site/site-origin";

/**
 * One entry of the site directory the switcher, footer, 404 and hub home list.
 *
 * @since 0.0.1
 */
export interface SiteEntry {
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
 * A package's entry in the site directory.
 *
 * @since 0.0.4
 */
export interface PackageEntry extends SiteEntry {
  /** `package.json#description`, verbatim. */
  readonly description: string;
}

/**
 * What a tab opens: a section of a package's site, a site's home, or the hub's brand page.
 *
 * @since 0.0.4
 */
export type TabId = SiteSection | "brand" | "home" | "overview";

/**
 * A tab in a package site's package bar.
 *
 * @since 0.0.1
 */
export interface SiteTab {
  readonly id: TabId;
  /** The URL path the tab opens: a section's index, or `/` for the home. */
  readonly url: string;
}

/**
 * Whether `pathname` is the index of the section at `section`, such as `/api`, or a page under it.
 *
 * @since 0.0.1
 */
export function isInSection(section: string, pathname: string): boolean {
  return pathname === section || pathname.startsWith(`${section}/`);
}

/**
 * The `aria-current` of `tab` at `pathname`: `page` on the page it opens, `true` on the rest of its section.
 *
 * @since 0.0.1
 */
export function tabCurrent(tab: SiteTab, pathname: string): "page" | "true" | undefined {
  if (pathname === tab.url) {
    return "page";
  }

  return tab.url !== "/" && isInSection(tab.url, pathname) ? "true" : undefined;
}

/**
 * Everything a site tells the shell about itself.
 *
 * @since 0.0.1
 */
export interface SiteConfig {
  /** Folder of the site's authored pages, from the repository root, for "Edit on GitHub". */
  readonly contentPath: string;
  /** The package's records the "On GitHub" block links to, from the repository root; a folder's path ends in `/`. */
  readonly githubFiles: ReadonlyArray<string>;
  readonly id: SiteId;
  /** The git ref GitHub links point at: the commit a deploy is built from, or `main`. */
  readonly ref: string;
  /** Tabs of the package bar; the hub's sit in the org bar. */
  readonly tabs: ReadonlyArray<SiteTab>;
  /** The package version the site documents, for the version badge. */
  readonly version?: string | undefined;
}

/**
 * Dấu, the hub's external sibling app.
 *
 * @since 0.0.1
 */
export const DAU_URL = "https://dau.codefastlabs.com";

function metadataOf(id: PackageId): PackageMetadata {
  const metadata = packages[id];

  if (metadata === undefined) {
    throw new Error(`No package.json metadata for "${id}"; is the docs-shell Vite plugin loaded?`);
  }

  return metadata;
}

/**
 * The hub's facts about one package.
 *
 * @since 0.0.1
 */
export function packageFacts(id: PackageId): PackageFacts {
  return factsOf(id, metadataOf(id));
}

/**
 * Every package's facts, in the switcher's order.
 *
 * @since 0.0.1
 */
export function allPackageFacts(): ReadonlyArray<PackageFacts> {
  return PACKAGE_IDS.map(packageFacts);
}

/**
 * The facts of the package a site documents; `undefined` on the hub.
 *
 * @since 0.0.1
 */
export function ownPackageFacts(id: SiteId): PackageFacts | undefined {
  return id === "hub" ? undefined : packageFacts(id);
}

/**
 * The settings of a package's site, all of them from what the package's folder holds.
 *
 * @since 0.0.1
 */
export function packageSite(id: PackageId): SiteConfig {
  const { records, sections, version } = metadataOf(id);
  const folder = `packages/${id}`;

  return {
    contentPath: `${folder}/docs`,
    githubFiles: records.map((name) => `${folder}/${name}`),
    id,
    ref: import.meta.env.VITE_RELEASE_REF ?? "main",
    tabs: [{ id: "overview", url: "/" }, ...sections.map((section) => ({ id: section, url: `/${section}` }))],
    version,
  };
}

function packageEntry(id: PackageId): PackageEntry {
  const metadata = metadataOf(id);

  return {
    description: metadata.description,
    id,
    live: PACKAGE_SITES[id].live,
    monogram: PACKAGE_SITES[id].monogram,
    name: id,
    packageName: `@codefast/${id}`,
    url: productionOrigin(id),
    version: metadata.version,
  };
}

/**
 * The package sites, in the switcher's order.
 *
 * @since 0.0.1
 */
export const PACKAGE_ENTRIES: ReadonlyArray<PackageEntry> = PACKAGE_IDS.map(packageEntry);

/**
 * Every Codefast site, hub first, then the packages in the switcher's order.
 *
 * @since 0.0.1
 */
export const SITES: ReadonlyArray<SiteEntry> = [
  { id: "hub", live: true, name: "codefastlabs.com", url: productionOrigin("hub") },
  ...PACKAGE_ENTRIES,
];

/**
 * Finds a site in the directory.
 *
 * @since 0.0.1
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
 *
 * @since 0.0.1
 */
export function siteOrigin(id: SiteId): string {
  return resolveSiteOrigin(id, import.meta.env);
}

/**
 * Whether a site has pages in a language, as every site has in English.
 *
 * @since 0.0.4
 */
export function siteShips(id: SiteId, language: SiteLanguage): boolean {
  return shipsLanguage(languages, id, language);
}

/**
 * The address of a page of a site: in the reader's language where the site ships it, in English where it does not.
 *
 * @since 0.0.4
 */
export function sitePageUrl(id: SiteId, path: string, language: SiteLanguage): string {
  return pageAddress(siteOrigin(id), path, siteShips(id, language) ? language : SOURCE_LANGUAGE);
}

/**
 * The site that has a page, by the address that a page of another site writes for it.
 *
 * @throws Error when the address is on none of the sites.
 */
export function siteAt(address: string): SiteEntry {
  const site = SITES.find(({ url }) => address === url || address.startsWith(`${url}/`));

  if (site === undefined) {
    throw new Error(`"${address}" is on none of the sites`);
  }

  return site;
}

/**
 * The same address in the reader's language, as {@link sitePageUrl} has it.
 *
 * @throws Error when the address is on none of the sites.
 */
export function translatedUrl(address: string, language: SiteLanguage): string {
  const { id, url } = siteAt(address);

  return sitePageUrl(id, address.slice(url.length) || "/", language);
}

/**
 * Where a link to a site goes: the site itself once it is live, as {@link sitePageUrl} has its home, and its package
 * folder on GitHub until then.
 *
 * @since 0.0.1
 */
export function siteHref(id: SiteId, language: SiteLanguage): string {
  return siteEntry(id).live || id === "hub" ? sitePageUrl(id, "/", language) : packageGithubUrl(id);
}

/**
 * The label of a site's search field, ⌘K placeholder and 404 search button: ui, whose pages are its components,
 * searches components.
 *
 * @since 0.0.1
 */
export function searchLabel(id: SiteId, { search }: Messages): string {
  if (id === "hub") {
    return search.hub;
  }

  return id === "ui" ? search.ui : search.site(siteEntry(id).name);
}
