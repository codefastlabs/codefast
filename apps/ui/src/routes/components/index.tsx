import { ComponentGallery } from "@internal/docs-shell/components/component-gallery";
import { loadGallery } from "@internal/docs-shell/gallery-loader";
import { pageHead } from "@internal/docs-shell/head";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function Gallery() {
  return <ComponentGallery key="all" />;
}

export const Route = createFileRoute("/components/")({
  component: Gallery,
  head: () =>
    pageHead({
      description: "Every @codefast/ui component, A to Z, by category.",
      path: "/components",
      site: siteConfig.id,
      title: "Components",
    }),
  loader: () => loadGallery(),
});
