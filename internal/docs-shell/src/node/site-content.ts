/** What a site shows of its package, found by convention: its pages with all they may name, and its API reference. */

import type { DocsApiPlugin } from "@internal/docs-api/vite-plugin";
import { docsApi } from "@internal/docs-api/vite-plugin";
import type { DocsContentOptions } from "@internal/docs-content/vite-plugin";
import { highlightCode } from "@internal/docs-content/vite-plugin";

import { PRESETS_PATH } from "#data/preset-paths";
import type { SiteLanguage } from "#messages/languages";
import { contentWords } from "#node/content-words";
import { MESSAGES } from "#node/messages";
import { readPackageMetadata, readPackagePeers } from "#node/package-metadata";
import {
  componentPageProblems,
  generatedPaths,
  siteDocsDir,
  siteFacts,
  siteLanguages,
  siteSources,
} from "#node/site-sources";
import { listedItems } from "#privacy/privacy-facts";
import { installPackages } from "#site/package-facts";
import { PACKAGE_IDS } from "#site/package-ids";
import type { SiteId } from "#site/site-origin";
import { productionOrigin } from "#site/site-origin";

/**
 * Options for {@link siteContent}.
 *
 * @since 0.0.1
 */
export interface SiteContentOptions {
  /** Whether to read the API reference from the package's `src/`; its built `dist/` is read otherwise. */
  readonly fromSource: boolean;
  /** Absolute path of the repository root, which shown file paths are relative to. */
  readonly repoRoot: string;
  readonly site: SiteId;
}

/** What `docsContent` compiles a site's pages with, and the pages built beside them, which the build renders too. */
interface SiteDocs extends DocsContentOptions {
  readonly generatedPages: ReadonlyArray<string>;
}

/**
 * The content of a site, as its Vite plugins take it.
 *
 * @since 0.0.1
 */
export interface SiteContent {
  /** Serves the package's API reference; without an outline, an empty one. */
  readonly api: DocsApiPlugin;
  readonly docs: SiteDocs;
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
  const { fromSource, repoRoot, site } = options;
  const docsDir = siteDocsDir(repoRoot, site);
  const problems = componentPageProblems(docsDir);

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
  const metadata = site === "hub" ? readPackageMetadata(repoRoot, PACKAGE_IDS) : undefined;
  const generatedPages = generatedPaths(docsDir);
  // What the pages of one language name in its words.
  const named = (language: SiteLanguage) => ({
    // What a page may name as `{{components}}` or `{{cookies}}`, filled in at compile.
    facts: siteFacts(docsDir, language),
    reference: generatedPages.includes(PRESETS_PATH)
      ? { href: PRESETS_PATH, title: MESSAGES[language].reference.presets }
      : undefined,
    // The `.md` twins list what the sites store as `<StoredItems>` does on the page.
    storedItems: listedItems(MESSAGES[language]),
    words: contentWords(language),
  });

  return {
    api,
    docs: {
      apiPages: api.api.pages,
      docsDir,
      examplesDir,
      generatedPages,
      // The `.md` twins install a package as its `<InstallCommand>` does on the page.
      installPackages: (packageName, dev) => installPackages(packageName, peers.get(packageName) ?? [], dev),
      languages: {
        en: named("en"),
        ...Object.fromEntries(siteLanguages(docsDir).map((language) => [language, named(language)])),
      },
      packages:
        metadata === undefined
          ? undefined
          : PACKAGE_IDS.map((id) => ({
              description: metadata[id].description,
              name: `@codefast/${id}`,
              url: productionOrigin(id),
              version: metadata[id].version,
            })),
      repoRoot,
    },
  };
}
