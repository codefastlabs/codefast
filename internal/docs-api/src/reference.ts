/** Places a package's extracted exports onto the pages its outline names, and checks that each lands exactly once. */

import type { ExtractedPackage, ExtractedSymbol } from "#extract";
import type { ApiIndex, ApiPage, ApiSymbol } from "#model";
import type { ApiOutline } from "#outline";

/**
 * Highlights a code snippet's lines as HTML; the site build passes the one its code blocks use.
 *
 * @since 0.0.0
 */
export type Highlight = (code: string, language: string) => Promise<string>;

/**
 * A package's whole API reference: the overview and every page.
 *
 * @since 0.0.0
 */
export interface ApiReference {
  readonly index: ApiIndex;
  readonly pages: ReadonlyArray<ApiPage>;
}

/**
 * Builds the reference, failing when an export is unplaced, placed twice, or named by the outline but not exported.
 *
 * @throws Error listing every placement problem at once.
 *
 * @since 0.0.0
 */
export async function buildReference(
  outline: ApiOutline,
  extracted: ExtractedPackage,
  highlight?: Highlight,
): Promise<ApiReference> {
  const byName = new Map(extracted.symbols.map((symbol) => [symbol.name, symbol]));
  const placedOn = new Map<string, string>();
  const problems: Array<string> = [];
  const slugs = new Set<string>();

  for (const page of outline.categories.flatMap((category) => category.pages)) {
    if (slugs.has(page.slug)) {
      problems.push(`page slug "${page.slug}" is used twice`);
    }

    slugs.add(page.slug);

    for (const name of page.exports ?? []) {
      const previous = placedOn.get(name);

      if (!byName.has(name)) {
        problems.push(`"${name}" is on page "${page.slug}" but ${extracted.name} does not export it`);
      } else if (previous !== undefined) {
        problems.push(`"${name}" is placed on both "${previous}" and "${page.slug}"`);
      } else {
        placedOn.set(name, page.slug);
      }
    }
  }

  const moduleOwners = new Map<string, string>();

  for (const page of outline.categories.flatMap((category) => category.pages)) {
    for (const module of page.modules ?? []) {
      const previous = moduleOwners.get(module);

      if (previous !== undefined) {
        problems.push(`module "${module}" is listed on both "${previous}" and "${page.slug}"`);
      } else if (!extracted.symbols.some((symbol) => symbol.module === module)) {
        problems.push(`module "${module}" on page "${page.slug}" declares no export`);
      } else {
        moduleOwners.set(module, page.slug);
      }
    }
  }

  for (const symbol of extracted.symbols) {
    if (placedOn.has(symbol.name)) {
      continue;
    }

    const owner = moduleOwners.get(symbol.module);

    if (owner === undefined) {
      problems.push(`"${symbol.name}" (declared in ${symbol.declaredIn}) is on no page`);
    } else {
      placedOn.set(symbol.name, owner);
    }
  }

  if (problems.length > 0) {
    throw new Error(`docs-api: the API outline does not match ${extracted.name}:\n  ${problems.join("\n  ")}`);
  }

  const pages: Array<ApiPage> = [];
  const categories: Array<ApiIndex["categories"][number]> = [];

  for (const category of outline.categories) {
    const summaries: Array<ApiIndex["categories"][number]["pages"][number]> = [];

    for (const page of category.pages) {
      const explicit = (page.exports ?? []).map((name) => byName.get(name)).filter((symbol) => symbol !== undefined);
      const fromModules = extracted.symbols.filter(
        (symbol) => placedOn.get(symbol.name) === page.slug && !explicit.includes(symbol),
      );
      const symbols = await Promise.all([...explicit, ...fromModules].map((symbol) => toApiSymbol(symbol, highlight)));

      pages.push({
        category: category.title,
        description: page.description,
        slug: page.slug,
        symbols,
        title: page.title,
      });
      const exports = [...symbols.filter(isValue), ...symbols.filter((symbol) => !isValue(symbol))].map(
        (symbol) => symbol.name,
      );
      const unknown = (page.leading ?? []).filter((name) => !exports.includes(name));

      if (unknown.length > 0) {
        throw new Error(`docs-api: page "${page.slug}" leads with ${unknown.join(", ")}, which it does not export`);
      }

      summaries.push({
        description: page.description,
        exports,
        leading: page.leading ?? exports.slice(0, LEADING_DEFAULT),
        slug: page.slug,
        title: page.title,
      });
    }

    categories.push({ pages: summaries, title: category.title });
  }

  return { index: { categories, packageName: extracted.name, version: extracted.version }, pages };
}

/**
 * How many exports the overview names on a page's row when the outline does not pick them.
 */
const LEADING_DEFAULT = 4;

/**
 * Whether an export is something a consumer calls or constructs, which the overview names before the types.
 */
function isValue(symbol: ApiSymbol): boolean {
  return symbol.kinds.some((kind) => kind === "class" || kind === "const" || kind === "enum" || kind === "function");
}

async function toApiSymbol(symbol: ExtractedSymbol, highlight: Highlight | undefined): Promise<ApiSymbol> {
  const { module: _module, ...apiSymbol } = symbol;

  return highlight === undefined ? apiSymbol : { ...apiSymbol, signatureHtml: await highlight(symbol.signature, "ts") };
}
