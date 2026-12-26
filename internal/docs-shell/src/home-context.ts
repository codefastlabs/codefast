import type { ManifestPage } from "@internal/docs-content/manifest";
import type { Context } from "react";
import { createContext, use } from "react";

/**
 * How a page lays out its `Section`s: `home` divides them with rules, as a site's home does; `page` stacks them without,
 * as a standalone page such as the hub's brand page does.
 *
 * @since 0.0.1
 */
export type SectionLayout = "home" | "page";

/**
 * What a home or standalone page tells the tags inside it.
 *
 * @since 0.0.1
 */
export interface PageLayoutValue {
  readonly layout: SectionLayout;
  readonly page: ManifestPage;
}

/**
 * The page a `Hero` titles and the layout its `Section`s take; unset inside a docs page.
 *
 * @since 0.0.1
 */
export const PageLayoutContext: Context<PageLayoutValue | undefined> = createContext<PageLayoutValue | undefined>(
  undefined,
);

/**
 * Reads the page a home tag sits on. The guard of `docs-content` keeps the home tags off a docs page, which sets none.
 *
 * @since 0.0.1
 */
export function usePageLayout(): PageLayoutValue {
  const value = use(PageLayoutContext);

  if (value === undefined) {
    throw new Error("A home tag is drawn outside a home or standalone page");
  }

  return value;
}

/**
 * Whether a code tag renders inside a `Hero`, where it shows its code alone.
 *
 * @since 0.0.1
 */
export const HeroContext: Context<boolean> = createContext(false);

/**
 * The id of the install command in a home's `Hero`, where a component page's "Install and set up" leads.
 *
 * @since 0.0.1
 */
export const INSTALL_ID = "install";
