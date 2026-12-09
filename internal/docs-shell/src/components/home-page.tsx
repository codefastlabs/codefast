import type { ManifestPage } from "@internal/docs-content/manifest";
import type { JSX, ReactNode } from "react";
import { use } from "react";

import { OnGithub } from "#components/on-github";
import { pageModule } from "#page-loader";
import { useSite } from "#site-context";
import { mdxComponents } from "#tags/mdx-components";

/**
 * Props for {@link HomePage}.
 */
export interface HomePageProps {
  /** Rendered after the authored content, such as the hub's package grid. */
  readonly children?: ReactNode;
  readonly page: ManifestPage;
}

/**
 * A site's home: the authored `index.mdx` under a hero header, then the "On GitHub" links.
 */
export function HomePage({ children, page }: HomePageProps): JSX.Element {
  const { config } = useSite();
  const module = use(pageModule(page.slug));
  const Content = module.default;

  return (
    <article
      className="mx-auto flex w-full max-w-[960px] flex-col gap-10 px-4 py-12 lg:px-6 lg:py-16"
      data-page-slug={page.slug}
      data-pagefind-body=""
      data-pagefind-meta={`site:${config.id}`}
    >
      <header className="flex flex-col gap-4">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{page.title}</h1>
        <p className="max-w-2xl text-lg text-pretty text-muted-foreground">{page.description}</p>
      </header>
      <div className="docs-prose">
        <Content components={mdxComponents} />
      </div>
      {children}
      <div className="border-t border-border pt-8">
        <OnGithub variant="page" />
      </div>
    </article>
  );
}
