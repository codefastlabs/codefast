import type { ManifestPage } from "@internal/docs-content/manifest";
import type { JSX } from "react";
import { use } from "react";
import { apiIndex } from "virtual:docs-api/index";
import { manifest } from "virtual:docs-content/pages";

import { apiPageModule } from "#api-loader";
import { INLINE_CODE_CLASS } from "#code-styles";
import { COMPONENTS_PATH, componentParts } from "#component-catalog";
import { CategoryNav, galleryModel } from "#components/component-gallery";
import { DocsFrame } from "#components/docs-frame";
import { Pager } from "#components/docs-pager";
import { PageActions } from "#components/page-actions";
import { PageMain } from "#components/page-main";
import { githubEditUrl } from "#github";
import { pageModule } from "#page-loader";
import { useSite } from "#site-context";
import { mdxComponents } from "#tags/mdx-components";

/**
 * A component page's slug: the last segment of its URL, which is its API page's slug too.
 */
export function componentSlug(page: Pick<ManifestPage, "url">): string {
  return page.url.slice(page.url.lastIndexOf("/") + 1);
}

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
 * A component's page beside the gallery's category rail: its header with the page actions, how many parts the module
 * exports and its import path, then the compiled MDX and the previous and next components.
 *
 * @remarks
 * The part count and the import path come from the API reference, so they follow the package with no edit to the page.
 * The route loader has already awaited the page, its demos and its API page (see `loadComponentPage`).
 */
export function ComponentPage({ page }: { readonly page: ManifestPage }): JSX.Element {
  const { config } = useSite();
  const slug = componentSlug(page);
  const module = use(pageModule(page.slug));
  const reference = use(apiPageModule(slug)).default;
  const Content = module.default;
  const parts = componentParts(reference.symbols).length;
  const importPath = `${apiIndex?.packageName ?? ""}/${slug}`;
  const { categories } = galleryModel(apiIndex?.categories ?? []);
  const current = categories.find((category) => category.name === reference.category);
  const { next, previous } = neighbours(page);

  return (
    <div className="flex w-full flex-1 flex-col md:flex-row md:items-stretch">
      {current === undefined ? null : <CategoryNav categories={categories} current={current} rail />}
      <PageMain>
        <DocsFrame
          crumbs={page}
          editUrl={githubEditUrl(`${config.contentPath}/${page.sourcePath}.mdx`)}
          section={page.section[0]}
          toc={module.toc}
        >
          <header className="flex flex-col gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-balance">{page.title}</h1>
            <p className="text-lg text-pretty text-muted-foreground">{page.description}</p>
          </header>
          <div
            className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border pb-5"
            data-pagefind-ignore=""
          >
            <PageActions slug={page.slug} />
            <span aria-hidden className="h-4 w-px bg-border" />
            <span className="text-sm text-muted-foreground">
              {parts} {parts === 1 ? "part" : "parts"}
            </span>
            <code className={`${INLINE_CODE_CLASS} ms-auto text-xs`}>{importPath}</code>
          </div>
          <div className="docs-prose">
            <Content components={mdxComponents} />
          </div>
          <div data-pagefind-ignore="">
            <Pager
              next={next === undefined ? undefined : { label: next.title, url: next.url }}
              previous={previous === undefined ? undefined : { label: previous.title, url: previous.url }}
            />
          </div>
        </DocsFrame>
      </PageMain>
    </div>
  );
}
