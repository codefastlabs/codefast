import { Badge } from "@codefast/ui/badge";
import type { ManifestPage } from "@internal/docs-content/manifest";
import type { JSX } from "react";
import { use } from "react";

import { DocsFrame } from "#components/docs-frame";
import { DocsPager } from "#components/docs-pager";
import { ExternalLinkLabel } from "#components/external-link-label";
import { PageActions } from "#components/page-actions";
import { githubBlobUrl, githubEditUrl } from "#github";
import { pageEyebrow } from "#page-kind";
import { pageModule } from "#page-loader";
import { useSite } from "#site-context";
import { mdxComponents } from "#tags/mdx-components";

/**
 * A docs page in its {@link DocsFrame}: the header, actions, the compiled MDX and, unless it is a section's index, the
 * pager.
 *
 * @remarks
 * The route loader has already awaited the page chunk (see `loadDocsPage`), so `use()` reads it without suspending and
 * the prerendered HTML holds the whole article.
 *
 * @since 0.0.1
 */
export function DocsPage({ page }: { readonly page: ManifestPage }): JSX.Element {
  const { config } = useSite();
  const module = use(pageModule(page.slug));
  const Content = module.default;
  const sourceFile = `${config.contentPath}/${page.sourcePath}.mdx`;
  const isSectionIndex = page.sourcePath.endsWith("/index");
  // A section's index lists its pages in `meta.json` order, so its edit opens that list, as the API overview's opens
  // `api.json`.
  const editUrl = githubEditUrl(isSectionIndex ? sourceFile.replace(/index\.mdx$/, "meta.json") : sourceFile);
  const eyebrow = pageEyebrow(page.url, page.section);
  const slash = sourceFile.lastIndexOf("/") + 1;

  return (
    <DocsFrame crumbs={page} editUrl={editUrl} section={page.section[0]} toc={module.toc}>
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
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border pb-5" data-pagefind-ignore="">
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
      {/* A section's index is where its pages start, not one of them, so it has no pager. */}
      {isSectionIndex ? null : (
        <div data-pagefind-ignore="">
          <DocsPager page={page} />
        </div>
      )}
    </DocsFrame>
  );
}
