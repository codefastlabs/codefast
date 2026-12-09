import { Badge } from "@codefast/ui/badge";
import type { ManifestPage } from "@internal/docs-content/manifest";
import type { JSX } from "react";
import { use } from "react";

import { DocsBreadcrumb } from "#components/docs-breadcrumb";
import { DocsPager } from "#components/docs-pager";
import { ExternalLinkLabel } from "#components/external-link-label";
import { PageActions } from "#components/page-actions";
import { TableOfContentsPopover, TableOfContentsRail } from "#components/table-of-contents";
import { githubBlobUrl, githubEditUrl } from "#github";
import { pageEyebrow } from "#page-kind";
import { pageModule } from "#page-loader";
import { useSite } from "#site-context";
import { mdxComponents } from "#tags/mdx-components";

/**
 * A docs page: the phone bar, breadcrumb, header, actions, the compiled MDX, the pager, and the TOC rail.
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
  const editUrl = githubEditUrl(sourceFile);
  const eyebrow = pageEyebrow(page.url, page.section);
  const slash = sourceFile.lastIndexOf("/") + 1;

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {/* Below 1280px the outline folds into this bar; below 768px the breadcrumb moves into it too. */}
      <div
        className="flex min-h-11 items-center justify-between gap-2 border-b border-border ps-4 pe-2 md:justify-end xl:hidden"
        data-pagefind-ignore=""
      >
        <DocsBreadcrumb className="min-w-0 md:hidden" page={page} withoutRoot />
        <TableOfContentsPopover editUrl={editUrl} toc={module.toc} />
      </div>
      <div className="flex min-w-0 flex-1">
        <article
          className="flex min-w-0 flex-1 justify-center px-4 pt-6 pb-12 md:px-12 md:pt-8 md:pb-18"
          data-page-slug={page.slug}
          data-pagefind-body=""
          data-pagefind-meta={
            page.section[0] === undefined ? `site:${config.id}` : `site:${config.id}, section:${page.section[0]}`
          }
        >
          <div className="flex w-full max-w-[720px] min-w-0 flex-col gap-5">
            <div className="max-md:hidden" data-pagefind-ignore="">
              <DocsBreadcrumb page={page} />
            </div>
            <header className="flex flex-col gap-3">
              {eyebrow === undefined ? null : (
                <p className="text-xs font-medium text-muted-foreground" data-pagefind-ignore="">
                  {eyebrow}
                </p>
              )}
              <h1 className="text-3xl font-semibold tracking-tight text-balance">{page.title}</h1>
              <p className="text-lg text-pretty text-muted-foreground">{page.description}</p>
              {page.apis === undefined ? null : (
                <ul aria-label="Concepts" className="flex flex-wrap gap-1.5">
                  {page.apis.map((api) => (
                    <li key={api}>
                      <Badge className="font-mono" variant="outline">
                        {api}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </header>
            <div
              className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border pb-5"
              data-pagefind-ignore=""
            >
              <PageActions slug={page.slug} />
              <a
                className="relative ms-auto font-mono text-xs wrap-anywhere text-muted-foreground before:absolute before:-inset-x-1 before:-inset-y-3.5 hover:text-foreground"
                href={githubBlobUrl(config.ref, sourceFile)}
              >
                {sourceFile.slice(0, slash)}
                <span className="whitespace-nowrap">
                  {sourceFile.slice(slash)}
                  <ExternalLinkLabel />
                </span>
              </a>
            </div>
            <div className="docs-prose">
              <Content components={mdxComponents} />
            </div>
            <div data-pagefind-ignore="">
              <DocsPager page={page} />
            </div>
          </div>
        </article>
        <TableOfContentsRail editUrl={editUrl} toc={module.toc} />
      </div>
    </div>
  );
}
