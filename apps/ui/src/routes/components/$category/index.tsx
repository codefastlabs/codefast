import { ComponentGallery, galleryCategory, loadGalleryDemos } from "@internal/docs-shell/components/component-gallery";
import { pageHead } from "@internal/docs-shell/head";
import { createFileRoute, notFound } from "@tanstack/react-router";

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
  loader: async ({
    params,
  }: {
    readonly params: { readonly category: string };
  }): Promise<{ id: string; name: string }> => {
    const category = galleryCategory(params.category);

    if (category === undefined) {
      throw notFound();
    }

    await loadGalleryDemos(params.category);

    return { id: params.category, name: category.name };
  },
});
