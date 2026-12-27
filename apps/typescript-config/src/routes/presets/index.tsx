import { loadPresetsIndex } from "@internal/docs-shell/data/preset-loader";
import { PresetsIndexPage } from "@internal/docs-shell/pages/presets-index-page";
import { pageHead } from "@internal/docs-shell/routes/head";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

export const Route = createFileRoute("/presets/")({
  component: PresetsIndexPage,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({ description: loaderData.description, path: "/presets", site: siteConfig.id, title: "Presets" })
      : {},
  loader: () => loadPresetsIndex(),
});
