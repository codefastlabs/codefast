import type { ManifestPage } from "@internal/docs-content/manifest";
import type { MDXComponents } from "mdx/types";
import type { ComponentType, JSX } from "react";
import { memo, use, useMemo } from "react";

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
 * A page's compiled MDX, rendered once per page.
 *
 * @remarks
 * A click on a `#fragment` link runs the route loader again, which hands the page over as a new object. Rendering the
 * content again for it would make React drop the server HTML of every demo that has not hydrated yet, so the page would
 * lose their height just as it scrolls to the target. One page's content never changes in a build, so the slug decides.
 *
 * @since 0.0.1
 */
export const PageContent: ComponentType<PageContentProps> = memo(
  function PageContent({ components, layout, page }: PageContentProps): JSX.Element {
    const { pageModule } = useDocs();
    const Content = use(pageModule(page.slug)).default;
    const value = useMemo(() => (layout === undefined ? undefined : { layout, page }), [layout, page]);

    return (
      <PageLayoutContext value={value}>
        <Content components={components} />
      </PageLayoutContext>
    );
  },
  (before, after) => before.page.slug === after.page.slug && before.layout === after.layout,
);
