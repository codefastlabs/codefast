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
import { Pager } from "#components/docs-pager";
import { PageActions } from "#components/page-actions";
import { PageContent } from "#components/page-content";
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
 * The component pages around `page`, in nav order: `meta.json` lists them as the API outline does.
 */
function neighbours(page: ManifestPage): {
  readonly next?: ManifestPage | undefined;
  readonly previous?: ManifestPage | undefined;
} {
  const pages = manifest.pages.filter((candidate) => candidate.url.startsWith(`${COMPONENTS_PATH}/`));
  const index = pages.findIndex((candidate) => candidate.url === page.url);

  return index < 0 ? {} : { next: pages[index + 1], previous: pages[index - 1] };
}

/**
 * A component's page beside the components of its category: its header with the page actions, how many parts the module
 * exports, its import path and the way to the install command on the home page, then the compiled MDX, which opens with
 * the component's first demo, and the previous and next components.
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
  const slug = componentSlug(page.url);
  const module = use(pageModule(page.slug));
  const reference = use(apiPageModule(slug)).default;
  const parts = componentParts(reference.symbols).length;
  const importPath = `${apiIndex?.packageName ?? ""}/${slug}`;
  const { categories } = galleryModel(apiIndex?.categories ?? []);
  const current = categories.find((category) => category.name === reference.category);
  const { next, previous } = neighbours(page);
  const toc = useMemo(() => [PREVIEW_ENTRY, ...module.toc], [module.toc]);

  return (
    <DocsLayout nav={<ComponentNav categories={categories} current={current} />}>
      <DocsFrame
        crumbs={page}
        crumbUrls={[COMPONENTS_PATH, current?.url]}
        editUrl={githubEditUrl(`${config.contentPath}/${page.sourcePath}.mdx`)}
        section={page.section[0]}
        toc={toc}
        wide
      >
        <header className="flex flex-col gap-2.5">
          <h1 className="text-3xl font-semibold tracking-tight text-balance">{page.title}</h1>
          <p className="text-lg text-pretty text-muted-foreground">{page.description}</p>
        </header>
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
        <div data-pagefind-ignore="">
          <Pager
            next={next === undefined ? undefined : { label: next.title, url: next.url }}
            previous={previous === undefined ? undefined : { label: previous.title, url: previous.url }}
          />
        </div>
      </DocsFrame>
    </DocsLayout>
  );
}
