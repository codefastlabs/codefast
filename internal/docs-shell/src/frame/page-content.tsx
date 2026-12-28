import type { ManifestPage } from "@internal/docs-content/manifest";
import type { MDXComponents } from "mdx/types";
import type { JSX } from "react";
import { use } from "react";

import { useDocs } from "#data/docs-context";
import type { SectionLayout } from "#tags/home-context";
import { PageLayoutContext } from "#tags/home-context";

/**
 * Props for {@link PageContent}.
 *
 * @since 0.0.1
 */
export interface PageContentProps {
  /** What draws the page's tags and elements: `homeComponents` on a home or standalone page, else `docsComponents`. */
  readonly components: MDXComponents;
  /** How a home or standalone page lays out its sections; unset on a docs page, which has none. */
  readonly layout?: SectionLayout | undefined;
  readonly page: ManifestPage;
}

/**
 * A page's compiled MDX, with the layout its sections read.
 *
 * @since 0.0.1
 */
export function PageContent({ components, layout, page }: PageContentProps): JSX.Element {
  const { pageModule } = useDocs();
  const Content = use(pageModule(page.slug).arrival()).default;

  return (
    <PageLayoutContext value={layout === undefined ? undefined : { layout, page }}>
      <Content components={components} />
    </PageLayoutContext>
  );
}
