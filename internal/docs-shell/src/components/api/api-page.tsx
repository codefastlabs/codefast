import { Badge } from "@codefast/ui/badge";
import type { JSX } from "react";
import { use } from "react";

import { apiAnchors } from "#api-anchors";
import { API_PATH, apiPageList, apiPageModule } from "#api-loader";
import { componentPageUrl } from "#component-catalog";
import { ApiSymbolSection } from "#components/api/api-symbol";
import { CAPTION_CODE_CLASS } from "#components/code/code-styles";
import { DocsFrame } from "#components/docs-frame";
import { EnglishContent } from "#components/english-content";
import { Pager } from "#components/pager";
import { SourceCaption, SourceFileRow } from "#components/reference-parts";
import { SiteLink } from "#components/site-link";
import { useDocs } from "#docs-context";
import { githubEditUrl } from "#github";
import { useSite } from "#site-context";

/**
 * How many import paths a page names at its top; a page with more leaves each to the export it belongs to.
 */
const LISTED_IMPORT_PATHS = 5;

/** The import paths in a sentence, as "a, b and c": British English writes no comma before the "and". */
const PATH_LIST = new Intl.ListFormat("en-GB");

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
  const { manifest } = useDocs();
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
  const componentUrl = componentPageUrl(page.category, slug);
  const hasComponentPage = manifest.pages.some((candidate) => candidate.url === componentUrl);
  const listedPaths = importPaths.length > LISTED_IMPORT_PATHS ? [] : importPaths;

  return (
    <EnglishContent>
      <DocsFrame
        editUrl={editUrl}
        eyebrow="API reference"
        lead={`${page.description} ${
          listedPaths.length === 0
            ? "Each is imported from its own path"
            : `Imported from ${PATH_LIST.format(listedPaths.map((importPath) => `\`${importPath}\``))}`
        }.`}
        section={["API", page.category]}
        title={page.title}
        toc={toc}
      >
        <SourceFileRow source={source?.path}>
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
        </SourceFileRow>
        <SourceCaption>
          Generated from <code className={CAPTION_CODE_CLASS}>dist/*.d.ts</code> at build · summaries and remarks from
          TSDoc
        </SourceCaption>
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
        <Pager
          pages={apiPageList().map((entry) => ({ label: entry.title, url: entry.url }))}
          url={`${API_PATH}/${slug}`}
        />
      </DocsFrame>
    </EnglishContent>
  );
}
