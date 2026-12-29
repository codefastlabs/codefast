import type { Context } from "react";
import { createContext, use } from "react";

import type { LanguageDocs } from "#data/page-loader";
import { ENGLISH_DOCS } from "#data/page-loader";

/**
 * The site's pages in the language of the address; English where nothing sets another one.
 *
 * @since 0.0.4
 */
export const DocsContext: Context<LanguageDocs> = createContext(ENGLISH_DOCS);

/**
 * Reads the site's pages in the language of the page.
 *
 * @since 0.0.4
 */
export function useDocs(): LanguageDocs {
  return use(DocsContext);
}
