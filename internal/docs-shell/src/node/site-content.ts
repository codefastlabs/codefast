/** What a site shows of its package, found by convention: its pages with all they may name, and its API reference. */

import type { DocsApiPlugin } from "@internal/docs-api/vite-plugin";
import { docsApi } from "@internal/docs-api/vite-plugin";
import type { DocsContentOptions } from "@internal/docs-content/vite-plugin";
import { highlightCode } from "@internal/docs-content/vite-plugin";

import { commandPaths } from "#node/commands";
import { readPackagePeers } from "#node/package-metadata";
import { presetPaths } from "#node/presets";
import { apiPaths, componentPageProblems, galleryPaths, siteDocsDir, siteFacts, siteSources } from "#node/site-sources";
import { installPackages } from "#package-facts";
import { PACKAGE_IDS } from "#package-ids";
import { PRESET_REFERENCE_TITLE, PRESETS_PATH } from "#preset-paths";
import { LISTED_ITEMS } from "#privacy-facts";
import type { SiteId } from "#site-origin";

/**
 * Options for {@link siteContent}.
 *
 * @since 0.0.1
 */
export interface SiteContentOptions {
  /** Whether to read the API reference from the package's `src/`; its built `dist/` is read otherwise. */
  readonly fromSource: boolean;
  /** Whether the site serves a component gallery under `/components`, built from its API outline. */
  readonly gallery?: boolean | undefined;
  /** Absolute path of the repository root, which shown file paths are relative to. */
  readonly repoRoot: string;
  readonly site: SiteId;
}

/**
 * The content of a site, as its Vite plugins take it.
 *
 * @since 0.0.1
 */
export interface SiteContent {
  /** Serves the package's API reference; without an outline, an empty one. */
  readonly api: DocsApiPlugin;
  /** What `docsContent` compiles the site's pages with. */
  readonly docs: DocsContentOptions;
}

/**
 * Finds what a site's pages are compiled with. The site's Vite config and the test that checks every page before a
 * merge both read it, so the test holds a page to what the site will.
 *
 * @throws Error when the pages of a component gallery are out of step with the API outline.
 *
 * @since 0.0.1
 */
export function siteContent(options: SiteContentOptions): SiteContent {
  const { fromSource, gallery = false, repoRoot, site } = options;
  const docsDir = siteDocsDir(repoRoot, site);
  const problems = gallery ? componentPageProblems(docsDir) : [];

  if (problems.length > 0) {
    throw new Error(`The component pages are out of step with the API outline:\n- ${problems.join("\n- ")}`);
  }

  const { apiOutline, examplesDir, packageDir } = siteSources(docsDir);
  const api = docsApi(
    apiOutline === undefined
      ? undefined
      : { fromSource, highlight: highlightCode, outline: apiOutline, packageDir, repoRoot },
  );
  const peers = readPackagePeers(repoRoot, PACKAGE_IDS);
  const presets = presetPaths(docsDir);

  return {
    api,
    docs: {
      apiPages: api.api.pages,
      docsDir,
      examplesDir,
      // What a page may name as `{{components}}` or `{{cookies}}`, filled in at compile.
      facts: siteFacts(docsDir),
      // These pages are built from data beside the authored ones, which may link them like their own.
      generatedPages: [
        ...apiPaths(docsDir),
        ...commandPaths(docsDir),
        ...presets,
        ...(gallery ? galleryPaths(docsDir) : []),
      ],
      // The `.md` twins install a package as its `<InstallCommand>` does on the page.
      installPackages: (packageName, dev) => installPackages(packageName, peers.get(packageName) ?? [], dev),
      reference: presets.length === 0 ? undefined : { href: PRESETS_PATH, title: PRESET_REFERENCE_TITLE },
      repoRoot,
      // The `.md` twins list what the sites store as `<StoredItems>` does on the page.
      storedItems: LISTED_ITEMS,
    },
  };
}
