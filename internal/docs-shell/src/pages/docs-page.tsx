import type { ManifestPage } from "@internal/docs-content/manifest";
import type { JSX } from "react";
import { use } from "react";

import { useDocs } from "#data/docs-context";
import { pageEyebrow, pageLabel } from "#data/page-kind";
import { DocsFrame } from "#frame/docs-frame";
import { PageActions } from "#frame/page-actions";
import { PageBoundary } from "#frame/page-boundary";
import { PageContent } from "#frame/page-content";
import { Pager } from "#frame/pager";
import { useMessages } from "#messages/context";
import { PageBody } from "#parts/english-content";
import { SourceFileRow } from "#parts/reference-parts";
import { githubEditUrl } from "#site/github";
import { useSite } from "#site/site-context";
import { docsComponents } from "#tags/docs-components";

/**
 * Props for {@link DocsPage}.
 *
 * @since 0.0.4
 */
export interface DocsPageProps {
  readonly page: ManifestPage;
}

function DocsPageView({ page }: DocsPageProps): JSX.Element {
  const { config } = useSite();
  const messages = useMessages();
  const { manifest, pageModule } = useDocs();
  const module = use(pageModule(page.slug).arrival());
  const sourceFile = `${config.contentPath}/${page.sourcePath}.mdx`;
  const isSectionIndex = page.sourcePath.endsWith("/index");
  // A section's index lists its pages in `meta.json` order, so its edit opens that list, as the API overview's opens
  // `api.json`.
  const editUrl = githubEditUrl(isSectionIndex ? sourceFile.replace(/index\.mdx$/, "meta.json") : sourceFile);

  return (
    <DocsFrame
      concepts={page.apis}
      editUrl={editUrl}
      eyebrow={pageEyebrow(page.url, page.section, messages)}
      lang={page.lang}
      lead={page.lead ?? page.description}
      section={page.section}
      title={page.title}
      toc={module.toc}
    >
      {isSectionIndex ? null : (
        <SourceFileRow source={sourceFile}>
          <PageActions page={page} />
        </SourceFileRow>
      )}
      <PageBody page={page}>
        <div className="docs-prose">
          <PageContent components={docsComponents} page={page} />
        </div>
      </PageBody>
      {/* A section's index is where its pages start, not one of them, so it has no pager. */}
      {isSectionIndex ? null : (
        <Pager
          pages={manifest.pages.map((entry) => ({ label: pageLabel(entry), lang: entry.lang, url: entry.url }))}
          url={page.url}
        />
      )}
    </DocsFrame>
  );
}

/**
 * A docs page in its {@link DocsFrame}: the actions and the compiled MDX, then the pager; a section's index has neither
 * actions nor pager.
 *
 * @remarks
 * The route loader has already awaited the page's script (see `loadDocsPage`), so `use()` reads it without suspending
 * and the prerendered HTML holds the whole article.
 *
 * @since 0.0.1
 */
export function DocsPage({ page }: DocsPageProps): JSX.Element {
  return (
    <PageBoundary slug={page.slug}>
      <DocsPageView page={page} />
    </PageBoundary>
  );
}
