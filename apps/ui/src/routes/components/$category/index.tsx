import type { GalleryCategoryData } from "@internal/docs-shell/data/gallery-loader";
import { loadGalleryCategory } from "@internal/docs-shell/data/gallery-loader";
import { ComponentGallery } from "@internal/docs-shell/pages/component-gallery";
import { pageHead } from "@internal/docs-shell/routes/head";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function GalleryCategory() {
  const { id } = Route.useLoaderData();

  return <ComponentGallery category={id} key={id} />;
}

export const Route = createFileRoute("/components/$category/")({
  component: GalleryCategory,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          description: `The @codefast/ui ${loaderData.name} components, A to Z.`,
          path: `/components/${loaderData.id}`,
          site: siteConfig.id,
          title: `${loaderData.name} components`,
        })
      : {},
  // The context is typed by hand: inferred, a loader that reads it loops back through `Route` and loses its data type.
  loader: ({ params }: { readonly params: { readonly category: string } }): Promise<GalleryCategoryData> =>
    loadGalleryCategory(params.category),
});
