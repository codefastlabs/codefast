import { Badge } from "@codefast/ui/badge";
import { FileCodeIcon } from "lucide-react";
import type { JSX } from "react";
import { use } from "react";

import { apiAnchors } from "#api-anchors";
import { apiPageList, apiPageModule } from "#api-loader";
import { ApiSymbolSection } from "#components/api/api-symbol";
import { DocsBreadcrumb } from "#components/docs-breadcrumb";
import { Pager } from "#components/docs-pager";
import { ExternalLinkLabel } from "#components/external-link-label";
import { TableOfContentsPopover, TableOfContentsRail } from "#components/table-of-contents";
import { githubBlobUrl, githubEditUrl } from "#github";
import { siteEntry } from "#site-config";
import { useSite } from "#site-context";

/**
 * An API page: one area of the package's exports, generated from its `dist/` declarations at build.
 *
 * @remarks
 * The route loader has already awaited the page chunk, so `use()` reads it without suspending and the prerendered HTML
 * holds every export. The page has no Markdown twin, so it carries no "Copy page" actions.
 */
export function ApiPageView({ slug }: { readonly slug: string }): JSX.Element {
  const { config } = useSite();
  const page = use(apiPageModule(slug)).default;
  const packageName = siteEntry(config.id).packageName ?? "";
  const anchors = apiAnchors(page.symbols.map((symbol) => symbol.name));
  const toc = page.symbols.map((symbol) => ({
    depth: 2 as const,
    id: anchors.get(symbol.name) ?? "",
    title: symbol.name,
  }));
  const source = page.symbols.find((symbol) => symbol.source !== undefined)?.source;
  const editUrl = githubEditUrl(source?.path ?? `${config.contentPath}/api.json`);
  const list = apiPageList();
  const index = list.findIndex((candidate) => candidate.slug === slug);
  const neighbour = (offset: number) => {
    const entry = index < 0 ? undefined : list[index + offset];

    return entry === undefined ? undefined : { label: entry.title, url: entry.url };
  };
  const crumbs = { section: ["API", page.category], title: page.title };
  const slash = (source?.path.lastIndexOf("/") ?? -1) + 1;

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div
        className="flex min-h-11 items-center justify-between gap-2 border-b border-border ps-4 pe-2 md:justify-end xl:hidden"
        data-pagefind-ignore=""
      >
        <DocsBreadcrumb className="min-w-0 md:hidden" page={crumbs} withoutRoot />
        <TableOfContentsPopover editUrl={editUrl} toc={toc} />
      </div>
      <div className="flex min-w-0 flex-1">
        <article
          className="flex min-w-0 flex-1 justify-center px-4 pt-6 pb-12 md:px-12 md:pt-8 md:pb-18"
          data-page-slug={`api/${slug}`}
          data-pagefind-body=""
          data-pagefind-meta={`site:${config.id}, section:API`}
        >
          <div className="flex w-full max-w-[720px] min-w-0 flex-col gap-5">
            <div className="max-md:hidden" data-pagefind-ignore="">
              <DocsBreadcrumb page={crumbs} />
            </div>
            <header className="flex flex-col gap-3">
              <p className="text-xs font-medium text-muted-foreground" data-pagefind-ignore="">
                API reference
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-balance">{page.title}</h1>
              <p className="text-lg text-pretty text-muted-foreground">
                {page.description} Imported from{" "}
                <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.875em]">{packageName}</code>.
              </p>
            </header>
            <div
              className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border pb-5"
              data-pagefind-ignore=""
            >
              <Badge className="font-mono" variant="outline">
                {packageName}
              </Badge>
              {source === undefined ? null : (
                <a
                  className="relative ms-auto font-mono text-xs wrap-anywhere text-muted-foreground before:absolute before:-inset-x-1 before:-inset-y-3.5 hover:text-foreground"
                  href={githubBlobUrl(config.ref, source.path)}
                >
                  {source.path.slice(0, slash)}
                  <span className="whitespace-nowrap">
                    {source.path.slice(slash)}
                    <ExternalLinkLabel />
                  </span>
                </a>
              )}
            </div>
            <p className="-mt-2 flex items-start gap-1.5 text-xs text-muted-foreground" data-pagefind-ignore="">
              <FileCodeIcon aria-hidden className="mt-0.5 size-3 shrink-0" />
              <span>
                Generated from <code className="font-mono">dist/*.d.ts</code> at build · {packageName} {config.version}{" "}
                · summaries and remarks from TSDoc
              </span>
            </p>
            <div className="flex flex-col gap-8">
              {page.symbols.map((symbol) => (
                <ApiSymbolSection key={symbol.name} anchor={anchors.get(symbol.name) ?? ""} symbol={symbol} />
              ))}
            </div>
            <div data-pagefind-ignore="">
              <Pager next={neighbour(1)} previous={neighbour(-1)} />
            </div>
          </div>
        </article>
        <TableOfContentsRail editUrl={editUrl} toc={toc} />
      </div>
    </div>
  );
}
