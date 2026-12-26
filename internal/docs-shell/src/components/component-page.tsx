import type { ManifestPage, TocEntry } from "@internal/docs-content/manifest";
import { componentSlug } from "@internal/docs-content/paths";
import type { JSX } from "react";
import { use, useMemo } from "react";
import { apiIndex } from "virtual:docs-api/index";
import { manifest } from "virtual:docs-content/pages";

import { apiPageModule } from "#api-loader";
import { COMPONENTS_PATH, componentDemo, componentParts } from "#component-catalog";
import { galleryModel } from "#components/component-gallery";
import { ComponentNav } from "#components/component-nav";
import { DocsFrame } from "#components/docs-frame";
import { DocsLayout } from "#components/docs-layout";
import { PageActions } from "#components/page-actions";
import { PageContent } from "#components/page-content";
import { Pager } from "#components/pager";
import { SiteLink } from "#components/site-link";
import { githubEditUrl } from "#github";
import { INSTALL_ID } from "#home-context";
import { pageModule } from "#page-loader";
import { useSite } from "#site-context";
import { LEAD_PREVIEW_ID, LeadDemoContext } from "#tags/component-preview";
import { ApiPageContext } from "#tags/props";

/**
 * The outline entry of the preview a component page opens with, whose heading the tag draws and the page does not write.
 */
const PREVIEW_ENTRY: TocEntry = { depth: 2, id: LEAD_PREVIEW_ID, title: "Preview" };

/**
 * A component's page beside the components of its category: the page's actions, how many parts the module exports, its
 * import path and the way to the install command on the home page, then the compiled MDX, which opens with the
 * component's first demo, and the previous and next components.
 *
 * @remarks
 * The part count, the import path and a `<Props>` table come from the API reference, so they follow the package with no
 * edit to the page. The route loader has already awaited the page, its demos and its API page (see
 * `loadComponentPageAt`).
 *
 * @since 0.0.1
 */
export function ComponentPage({ page }: { readonly page: ManifestPage }): JSX.Element {
  const { config } = useSite();
  const slug = componentSlug(page.url);
  const module = use(pageModule(page.slug));
  const reference = use(apiPageModule(slug)).default;
  const parts = componentParts(reference.symbols).length;
  const importPath = `${apiIndex?.packageName ?? ""}/${slug}`;
  const { categories } = galleryModel(apiIndex?.categories ?? []);
  const current = categories.find((category) => category.name === reference.category);
  const toc = useMemo(() => [PREVIEW_ENTRY, ...module.toc], [module.toc]);

  return (
    <DocsLayout nav={<ComponentNav categories={categories} current={current} />}>
      <DocsFrame
        editUrl={githubEditUrl(`${config.contentPath}/${page.sourcePath}.mdx`)}
        folderUrls={[COMPONENTS_PATH, current?.url]}
        lead={page.lead ?? page.description}
        section={page.section}
        title={page.title}
        toc={toc}
        wide
      >
        <div className="flex flex-wrap items-center gap-3" data-pagefind-ignore="">
          <PageActions slug={page.slug} />
          <div className="ms-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground max-md:ms-0 max-md:basis-full">
            <span>
              {parts} {parts === 1 ? "part" : "parts"}
            </span>
            <code className="font-mono wrap-anywhere">{importPath}</code>
            <SiteLink className="hit-area underline underline-offset-4 hover:text-foreground" hash={INSTALL_ID} to="/">
              Install and set up
            </SiteLink>
          </div>
        </div>
        <div className="docs-prose">
          <ApiPageContext value={reference}>
            <LeadDemoContext value={componentDemo(slug)}>
              <PageContent page={page} />
            </LeadDemoContext>
          </ApiPageContext>
        </div>
        {/* `meta.json` lists the components as the API outline does, so the pager walks them in the nav's order. */}
        <Pager
          pages={manifest.pages
            .filter((entry) => entry.url.startsWith(`${COMPONENTS_PATH}/`))
            .map((entry) => ({ label: entry.title, url: entry.url }))}
          url={page.url}
        />
      </DocsFrame>
    </DocsLayout>
  );
}
