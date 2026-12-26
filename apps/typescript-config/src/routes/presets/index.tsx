import { PresetsIndexPage } from "@internal/docs-shell/components/presets/presets-index-page";
import { pageHead } from "@internal/docs-shell/head";
import { loadPresetsIndex } from "@internal/docs-shell/preset-loader";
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
