import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

import { readOutline } from "@internal/docs-api/outline";

import { categoryId, COMPONENTS_PATH, componentCategories } from "#data/component-catalog";
import { API_OUTLINE_FILE } from "#node/site-sources";
import { PACKAGE_IDS } from "#site/package-ids";
import type { PackageId } from "#site/package-ids";
import { productionOrigin } from "#site/site-origin";

const PACKAGES_ON_GITHUB = "https://github.com/codefastlabs/codefast/blob/main/packages";

/**
 * The records the old site rendered under `/docs/<pkg>/<kind>`: a file at the package's root, or a folder named after
 * the kind whose files were pages of their own.
 */
const RECORD_FILES = {
  architecture: "ARCHITECTURE.md",
  changelog: "CHANGELOG.md",
  contributing: "CONTRIBUTING.md",
  decisions: "DECISIONS.md",
  spec: "SPEC.md",
} as const;

/**
 * A Nitro route rule that sends one path, or a `**` pattern of paths, elsewhere for good.
 *
 * @since 0.0.1
 */
export interface RedirectRule {
  readonly redirect: { readonly status: 308; readonly to: string };
}

/**
 * The redirects that keep every URL codefastlabs.com served before the hub working: the packages' docs, and the ui
 * component pages at both addresses they have had.
 *
 * @remarks
 * - A package's overview opens its site, and a record such as `DECISIONS.md` opens on GitHub, where the records stay. A
 *   component opens its own page on the ui site.
 * - A path no page is known for falls to the pattern above it, which opens the site or the package's folder.
 * - Each `.md` twin follows its page.
 *
 * @since 0.0.1
 */
export function legacyRedirects(repoRoot: string): Record<string, RedirectRule> {
  const targets: Record<string, string> = {
    "/docs": `${productionOrigin("hub")}/#packages`,
    ...uiTargets(repoRoot),
  };

  for (const id of PACKAGE_IDS) {
    if (id !== "ui") {
      Object.assign(targets, packageTargets(repoRoot, id, id));
    }
  }

  // `@codefast/tv` under its former name.
  Object.assign(targets, packageTargets(repoRoot, "tv", "tailwind-variants"));

  return Object.fromEntries(Object.entries(targets).map(([from, to]) => [from, { redirect: { status: 308, to } }]));
}

function packageTargets(repoRoot: string, id: PackageId, slug: string): Record<string, string> {
  const base = `/docs/${slug}`;
  const targets: Record<string, string> = {
    [`${base}/**`]: `https://github.com/codefastlabs/codefast/tree/main/packages/${id}`,
    [`${base}.md`]: `${productionOrigin(id)}/index.md`,
    [base]: productionOrigin(id),
  };

  for (const [kind, file] of Object.entries(RECORD_FILES)) {
    for (const [page, source] of recordPages(path.join(repoRoot, "packages", id), kind, file)) {
      targets[`${base}/${page}`] = `${PACKAGES_ON_GITHUB}/${id}/${source}`;
      targets[`${base}/${page}.md`] = `${PACKAGES_ON_GITHUB}/${id}/${source}`;
    }
  }

  return targets;
}

/** Each page of a kind, by its path under `/docs/<pkg>/`, with the file it was rendered from. */
function recordPages(packageDir: string, kind: string, file: string): Array<readonly [page: string, source: string]> {
  const pages: Array<readonly [string, string]> = existsSync(path.join(packageDir, file)) ? [[kind, file]] : [];
  const folder = path.join(packageDir, kind);

  if (!existsSync(folder)) {
    return pages;
  }

  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (entry.isDirectory() && existsSync(path.join(folder, entry.name, "README.md"))) {
      pages.push([`${kind}/${entry.name.toLowerCase()}`, `${kind}/${entry.name}/README.md`]);
    } else if (entry.name === "README.md") {
      pages.push([kind, `${kind}/README.md`]);
    } else if (entry.name.endsWith(".md")) {
      pages.push([`${kind}/${entry.name.slice(0, -".md".length).toLowerCase()}`, `${kind}/${entry.name}`]);
    }
  }

  return pages;
}

function uiTargets(repoRoot: string): Record<string, string> {
  const origin = productionOrigin("ui");
  const gallery = `${origin}${COMPONENTS_PATH}`;
  const targets: Record<string, string> = { "/about": origin, "/ui": origin, "/ui/**": origin };
  // Read outright, so a moved outline fails the build and never drops the components' redirects unseen.
  const { categories } = readOutline(path.join(repoRoot, "packages/ui/docs", API_OUTLINE_FILE));

  for (const base of ["/components", "/ui/components"]) {
    targets[base] = gallery;
    targets[`${base}/**`] = gallery;

    for (const category of componentCategories(categories)) {
      for (const { slug } of category.pages) {
        targets[`${base}/${slug}`] = `${gallery}/${categoryId(category.title)}/${slug}`;
        targets[`${base}/${slug}.md`] = `${gallery}/${categoryId(category.title)}/${slug}.md`;
      }
    }

    // The old site drew data tables on a component page; the ui site has a guide for them.
    targets[`${base}/data-table`] = `${origin}/guides/how-to/build-a-data-table`;
    targets[`${base}/data-table.md`] = `${origin}/guides/how-to/build-a-data-table.md`;
  }

  return targets;
}
