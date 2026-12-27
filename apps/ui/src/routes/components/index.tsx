import { loadGallery } from "@internal/docs-shell/data/gallery-loader";
import { ComponentGallery } from "@internal/docs-shell/pages/component-gallery";
import { pageHead } from "@internal/docs-shell/routes/head";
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
