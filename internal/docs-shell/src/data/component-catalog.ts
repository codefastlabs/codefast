/**
 * The API category that holds what a package exports beside its components: the home page's building-blocks section
 * links it, so the category cards and the component gallery leave it out.
 *
 * @since 0.0.1
 */
export const BUILDING_BLOCKS_CATEGORY = "Building blocks";

/**
 * The URL path of a component package's gallery; each category has a page under it at its id.
 *
 * @since 0.0.1
 */
export const COMPONENTS_PATH = "/components";

/**
 * The categories of an API outline that hold components: every one but {@link BUILDING_BLOCKS_CATEGORY}.
 *
 * @since 0.0.1
 */
export function componentCategories<Category extends { readonly title: string }>(
  categories: ReadonlyArray<Category>,
): Array<Category> {
  return categories.filter((category) => category.title !== BUILDING_BLOCKS_CATEGORY);
}

/**
 * How many components an API outline's categories hold: one page per component.
 *
 * @since 0.0.1
 */
export function componentCount(
  categories: ReadonlyArray<{ readonly pages: ReadonlyArray<unknown>; readonly title: string }>,
): number {
  return componentCategories(categories).reduce((total, category) => total + category.pages.length, 0);
}

/**
 * The id a category takes in a URL or fragment: its title in lower case, each run of other characters a `-`.
 *
 * @since 0.0.1
 */
export function categoryId(title: string): string {
  return title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
}

/**
 * The folder that holds a component package's pages on its components, in the folder of each language, with one
 * subfolder per category id.
 *
 * @since 0.0.1
 */
export const COMPONENTS_FOLDER = "components";

/**
 * The URL path of a component's page: under its category's gallery page, as its file sits under the category's folder.
 *
 * @since 0.0.1
 */
export function componentPageUrl(categoryTitle: string, slug: string): string {
  return `${COMPONENTS_PATH}/${categoryId(categoryTitle)}/${slug}`;
}

/**
 * The demo a component's page previews first and its gallery card draws: `docs/demos/<slug>-demo.tsx`.
 *
 * @since 0.0.1
 */
export function componentDemo(slug: string): string {
  return `${slug}-demo`;
}

/**
 * A component's parts: the module's runtime exports named as components (`Select`, `SelectTrigger`), leaving out its
 * types, hooks, variant functions and constants.
 *
 * @since 0.0.1
 */
export function componentParts(
  symbols: ReadonlyArray<{ readonly kinds: ReadonlyArray<string>; readonly name: string }>,
): Array<string> {
  return symbols
    .filter(
      (symbol) =>
        /^[A-Z][a-z]/.test(symbol.name) &&
        symbol.kinds.some((kind) => kind === "function" || kind === "const" || kind === "class"),
    )
    .map((symbol) => symbol.name);
}
