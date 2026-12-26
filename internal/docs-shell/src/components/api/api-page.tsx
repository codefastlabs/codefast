import { Badge } from "@codefast/ui/badge";
import { FileCodeIcon } from "lucide-react";
import type { JSX } from "react";
import { Fragment, use } from "react";
import { manifest } from "virtual:docs-content/pages";

import { apiAnchors } from "#api-anchors";
import { apiPageList, apiPageModule } from "#api-loader";
import { componentPageUrl } from "#component-catalog";
import { ApiSymbolSection } from "#components/api/api-symbol";
import { CAPTION_CODE_CLASS, INLINE_CODE_CLASS } from "#components/code/code-styles";
import { DocsFrame } from "#components/docs-frame";
import { Pager } from "#components/docs-pager";
import { SourceLink } from "#components/reference-parts";
import { SiteLink } from "#components/site-link";
import { githubEditUrl } from "#github";
import { useSite } from "#site-context";

/**
 * How many import paths a page names at its top; a page with more leaves each to the export it belongs to.
 */
const LISTED_IMPORT_PATHS = 5;

/**
 * An API page: one area of the package's exports, generated from its `dist/` declarations at build. A component's leads
 * to the page with its examples.
 *
 * @remarks
 * The route loader has already awaited the page chunk, so `use()` reads it without suspending and the prerendered HTML
 * holds every export. The page has no Markdown twin, so it carries no "Copy page" actions.
 *
 * @since 0.0.1
 */
export function ApiPageView({ slug }: { readonly slug: string }): JSX.Element {
  const { config } = useSite();
  const page = use(apiPageModule(slug)).default;
  const importPaths = [...new Set(page.symbols.map((symbol) => symbol.importPath))];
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
  const componentUrl = componentPageUrl(page.category, slug);
  const hasComponentPage = manifest.pages.some((candidate) => candidate.url === componentUrl);
  const listedPaths = importPaths.length > LISTED_IMPORT_PATHS ? [] : importPaths;

  return (
    <DocsFrame crumbs={crumbs} editUrl={editUrl} section="API" toc={toc}>
      <header className="flex flex-col gap-3">
        <p className="text-xs font-medium text-muted-foreground" data-pagefind-ignore="">
          API reference
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">{page.title}</h1>
        <p className="text-lg text-pretty text-muted-foreground">
          {page.description} {listedPaths.length === 0 ? "Each is imported from its own path" : "Imported from "}
          {listedPaths.map((importPath, index) => (
            <Fragment key={importPath}>
              {index === 0 ? null : index === listedPaths.length - 1 ? " and " : ", "}
              <code className={INLINE_CODE_CLASS}>{importPath}</code>
            </Fragment>
          ))}
          .
        </p>
      </header>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border pb-5" data-pagefind-ignore="">
        {listedPaths.map((importPath) => (
          <Badge
            key={importPath}
            className="h-auto max-w-full shrink font-mono wrap-anywhere whitespace-normal"
            variant="outline"
          >
            {importPath}
          </Badge>
        ))}
        {hasComponentPage ? (
          <SiteLink
            className="hit-area text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
            to={componentUrl}
          >
            Examples and usage
          </SiteLink>
        ) : null}
        {source === undefined ? null : <SourceLink source={source.path} />}
      </div>
      <p className="-mt-3 flex items-start gap-1.5 text-xs text-muted-foreground" data-pagefind-ignore="">
        <FileCodeIcon aria-hidden className="mt-0.5 size-3 shrink-0" />
        <span>
          Generated from <code className={CAPTION_CODE_CLASS}>dist/*.d.ts</code> at build · summaries and remarks from
          TSDoc
        </span>
      </p>
      <div className="flex flex-col gap-5">
        {page.symbols.map((symbol) => (
          <ApiSymbolSection
            key={symbol.name}
            anchor={anchors.get(symbol.name) ?? ""}
            showsImport={importPaths.length > 1}
            symbol={symbol}
          />
        ))}
      </div>
      <div data-pagefind-ignore="">
        <Pager next={neighbour(1)} previous={neighbour(-1)} />
      </div>
    </DocsFrame>
  );
}
