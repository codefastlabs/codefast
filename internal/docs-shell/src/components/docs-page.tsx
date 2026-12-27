import type { ManifestPage } from "@internal/docs-content/manifest";
import type { JSX } from "react";
import { use } from "react";

import { DocsFrame } from "#components/docs-frame";
import { PageBody } from "#components/english-content";
import { PageActions } from "#components/page-actions";
import { PageContent } from "#components/page-content";
import { Pager } from "#components/pager";
import { SourceFileRow } from "#components/reference-parts";
import { useDocs } from "#docs-context";
import { githubEditUrl } from "#github";
import { useMessages } from "#messages/context";
import { pageEyebrow, pageLabel } from "#page-kind";
import { useSite } from "#site-context";
import { docsComponents } from "#tags/docs-components";

/**
 * A docs page in its {@link DocsFrame}: the actions and the compiled MDX, then the pager; a section's index has neither
 * actions nor pager.
 *
 * @remarks
 * The route loader has already awaited the page chunk (see `loadDocsPage`), so `use()` reads it without suspending and
 * the prerendered HTML holds the whole article.
 *
 * @since 0.0.1
 */
export function DocsPage({ page }: { readonly page: ManifestPage }): JSX.Element {
  const { config } = useSite();
  const messages = useMessages();
  const { manifest, pageModule } = useDocs();
  const module = use(pageModule(page.slug));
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
