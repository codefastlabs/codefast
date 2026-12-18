import type { ManifestPage } from "@internal/docs-content/manifest";
import type { JSX } from "react";
import { use } from "react";

import { PageMain } from "#components/page-main";
import { PageLayoutContext } from "#home-context";
import { pageModule } from "#page-loader";
import { useSite } from "#site-context";
import { mdxComponents } from "#tags/mdx-components";

/**
 * Props for {@link HomePage} and {@link StandalonePage}.
 *
 * @since 0.0.1
 */
export interface HomePageProps {
  readonly page: ManifestPage;
}

/**
 * A site's home: its authored `index.mdx` across the page's full width, a `Hero` titled with the page's front matter,
 * then `Section`s divided by rules.
 *
 * @since 0.0.1
 */
export function HomePage({ page }: HomePageProps): JSX.Element {
  const { config } = useSite();
  const Content = use(pageModule(page.slug)).default;

  return (
    <PageLayoutContext value={{ layout: "home", page }}>
      <PageMain>
        <article
          className="mx-auto flex w-full max-w-[1440px] flex-col px-6 max-md:px-4 [&>section:last-child]:pb-24"
          data-pagefind-body=""
          data-pagefind-meta={`site:${config.id}`}
        >
          <Content components={mdxComponents} />
        </article>
      </PageMain>
    </PageLayoutContext>
  );
}

/**
 * A page of its own outside the docs frame, such as the hub's brand page: its title and description, then its
 * `Section`s stacked in a 1120px column.
 *
 * @since 0.0.1
 */
export function StandalonePage({ page }: HomePageProps): JSX.Element {
  const { config } = useSite();
  const Content = use(pageModule(page.slug)).default;

  return (
    <PageLayoutContext value={{ layout: "page", page }}>
      <PageMain>
        <article
          className="mx-auto flex w-full max-w-[1120px] flex-col gap-16 px-6 pt-16 pb-24 max-md:px-4"
          data-pagefind-body=""
          data-pagefind-meta={`site:${config.id}`}
        >
          <header className="flex flex-col gap-4">
            <h1 className="text-4xl font-semibold tracking-tight text-balance max-md:text-3xl">{page.title}</h1>
            <p className="max-w-[600px] text-lg text-pretty text-muted-foreground">{page.description}</p>
          </header>
          <Content components={mdxComponents} />
        </article>
      </PageMain>
    </PageLayoutContext>
  );
}
