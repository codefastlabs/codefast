import type { ManifestPage, TocEntry } from "@internal/docs-content/manifest";
import { componentSlug } from "@internal/docs-content/paths";
import type { JSX } from "react";
import { use, useMemo } from "react";
import { apiIndex } from "virtual:docs-api/index";

import { apiPageModule } from "#api-loader";
import { COMPONENTS_PATH, componentDemo, componentParts } from "#component-catalog";
import { ComponentNav } from "#components/component-nav";
import { DocsFrame } from "#components/docs-frame";
import { PageBody } from "#components/english-content";
import { PageActions } from "#components/page-actions";
import { PageContent } from "#components/page-content";
import { Pager } from "#components/pager";
import { SiteLink } from "#components/site-link";
import { useDocs } from "#docs-context";
import { galleryModel } from "#gallery-loader";
import { githubEditUrl } from "#github";
import { INSTALL_ID } from "#home-context";
import { useMessages } from "#messages/context";
import { en } from "#messages/en";
import { useSite } from "#site-context";
import { LEAD_PREVIEW_ID, LeadDemoContext } from "#tags/component-preview";
import { docsComponents } from "#tags/docs-components";
import { ApiPageContext } from "#tags/props";

/**
 * A component's page beside the components of its category: the page's actions, how many parts the module exports, its
 * import path and the way to the install command on the home page, then the compiled MDX, which opens with the
 * component's first demo, and the previous and next components.
 *
 * @remarks
 * The part count, the import path and a `<Props>` table come from the API reference, so they follow the package with no
 * edit to the page. The route loader has already awaited the page, its demos and its API page (see
 * `loadComponentPage`).
 *
 * @since 0.0.1
 */
export function ComponentPage({ page }: { readonly page: ManifestPage }): JSX.Element {
  const { config } = useSite();
  const messages = useMessages();
  const { component } = messages;
  const { preview } = page.lang === undefined ? messages : en;
  const { manifest, pageModule } = useDocs();
  const slug = componentSlug(page.url);
  const module = use(pageModule(page.slug));
  const reference = use(apiPageModule(slug)).default;
  const parts = componentParts(reference.symbols).length;
  const importPath = `${apiIndex?.packageName ?? ""}/${slug}`;
  const { categories } = galleryModel(apiIndex?.categories ?? []);
  const current = categories.find((category) => category.name === reference.category);
  // The page opens with a preview whose heading the tag draws, so the page's own outline does not have it.
  const toc = useMemo(
    (): Array<TocEntry> => [{ depth: 2, id: LEAD_PREVIEW_ID, title: preview.preview }, ...module.toc],
    [module.toc, preview.preview],
  );

  return (
    <DocsFrame
      editUrl={githubEditUrl(`${config.contentPath}/${page.sourcePath}.mdx`)}
      folderUrls={[COMPONENTS_PATH, current?.url]}
      lang={page.lang}
      lead={page.lead ?? page.description}
      nav={<ComponentNav categories={categories} current={current} />}
      section={page.section}
      title={page.title}
      toc={toc}
      wide
    >
      <div className="flex flex-wrap items-center gap-3" data-pagefind-ignore="">
        <PageActions page={page} />
        <div className="ms-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground max-md:ms-0 max-md:basis-full">
          <span>{component.parts(parts)}</span>
          <code className="font-mono wrap-anywhere">{importPath}</code>
          <SiteLink className="hit-area underline underline-offset-4 hover:text-foreground" hash={INSTALL_ID} to="/">
            {component.install}
          </SiteLink>
        </div>
      </div>
      <PageBody page={page}>
        <div className="docs-prose">
          <ApiPageContext value={reference}>
            <LeadDemoContext value={componentDemo(slug)}>
              <PageContent components={docsComponents} page={page} />
            </LeadDemoContext>
          </ApiPageContext>
        </div>
      </PageBody>
      {/* `meta.json` lists the components as the API outline does, so the pager walks them in the nav's order. */}
      <Pager
        pages={manifest.pages
          .filter((entry) => entry.url.startsWith(`${COMPONENTS_PATH}/`))
          .map((entry) => ({ label: entry.title, lang: entry.lang, url: entry.url }))}
        url={page.url}
      />
    </DocsFrame>
  );
}
