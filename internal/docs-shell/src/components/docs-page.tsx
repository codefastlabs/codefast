import type { ManifestPage } from "@internal/docs-content/manifest";
import type { JSX } from "react";
import { use } from "react";

import { DocsBreadcrumb } from "#components/docs-breadcrumb";
import { DocsPager } from "#components/docs-pager";
import { ExternalLinkLabel } from "#components/external-link-label";
import { PageActions } from "#components/page-actions";
import { TableOfContentsPopover, TableOfContentsRail } from "#components/table-of-contents";
import { githubBlobUrl, githubEditUrl } from "#github";
import { pageModule } from "#page-loader";
import { useSite } from "#site-context";
import { mdxComponents } from "#tags/mdx-components";

/**
 * A docs page: breadcrumb, header, actions, the compiled MDX, the pager, and the TOC rail.
 *
 * @remarks
 * The route loader has already awaited the page chunk (see `loadDocsPage`), so `use()` reads it without suspending and
 * the prerendered HTML holds the whole article.
 */
export function DocsPage({ page }: { readonly page: ManifestPage }): JSX.Element {
  const { config } = useSite();
  const module = use(pageModule(page.slug));
  const Content = module.default;
  const sourceFile = `${config.contentPath}/${page.sourcePath}.mdx`;

  return (
    <div className="flex min-w-0 flex-1 gap-10">
      <article
        className="min-w-0 flex-1 py-8"
        data-page-slug={page.slug}
        data-pagefind-body=""
        data-pagefind-meta={`site:${config.id}`}
      >
        <div className="mx-auto flex max-w-[720px] flex-col gap-6">
          <div data-pagefind-ignore="">
            <DocsBreadcrumb page={page} />
          </div>
          <header className="flex flex-col gap-3">
            {page.section.length > 0 ? (
              <p className="text-sm font-medium text-primary" data-pagefind-ignore="">
                {page.section.at(-1)}
              </p>
            ) : null}
            <h1 className="text-3xl font-semibold tracking-tight text-balance">{page.title}</h1>
            <p className="text-lg text-pretty text-muted-foreground">{page.description}</p>
            <div className="flex flex-wrap items-center gap-2" data-pagefind-ignore="">
              <PageActions slug={page.slug} />
              <TableOfContentsPopover toc={module.toc} />
              <a
                className="inline-flex basis-full items-center gap-1 truncate font-mono text-xs text-muted-foreground hover:text-foreground"
                href={githubBlobUrl(config.ref, sourceFile)}
              >
                {sourceFile}
                <ExternalLinkLabel />
              </a>
            </div>
          </header>
          <div className="docs-prose">
            <Content components={mdxComponents} />
          </div>
          <div data-pagefind-ignore="">
            <DocsPager page={page} />
          </div>
        </div>
      </article>
      <TableOfContentsRail editUrl={githubEditUrl(sourceFile)} toc={module.toc} />
    </div>
  );
}
