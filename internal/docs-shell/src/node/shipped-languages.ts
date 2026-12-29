import type { Plugin } from "vite";

import type { ShippedLanguages } from "#messages/languages";
import { siteDocsDir, siteLanguages } from "#node/site-sources";
import { PACKAGE_IDS } from "#site/package-ids";

const LANGUAGES_MODULE_ID = "virtual:docs-shell/languages";

const RESOLVED_ID = `\0${LANGUAGES_MODULE_ID}`;

/**
 * Reads the languages each docs site ships beyond English from the folders of its pages.
 *
 * @since 0.0.4
 */
export function readShippedLanguages(repoRoot: string): ShippedLanguages {
  return Object.fromEntries(
    (["hub", ...PACKAGE_IDS] as const)
      .map((site) => [site, siteLanguages(siteDocsDir(repoRoot, site))] as const)
      .filter(([, shipped]) => shipped.length > 0),
  );
}

/**
 * Serves `virtual:docs-shell/languages`: the languages each docs site ships beyond English, read from the folders of its
 * pages, so a link to another site can open it in the reader's language where it has that language.
 *
 * @since 0.0.4
 */
export function shippedLanguages(options: { readonly repoRoot: string }): Plugin {
  return {
    load(id) {
      if (id !== RESOLVED_ID) {
        return undefined;
      }

      return `export const languages = ${JSON.stringify(readShippedLanguages(options.repoRoot))};`;
    },
    name: "docs-shell-shipped-languages",
    resolveId(id) {
      return id === LANGUAGES_MODULE_ID ? RESOLVED_ID : undefined;
    },
  };
}
