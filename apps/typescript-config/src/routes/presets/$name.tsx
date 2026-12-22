import { DocsLayout } from "@internal/docs-shell/components/docs-layout";
import { PresetPage } from "@internal/docs-shell/components/presets/preset-page";
import { pageHead } from "@internal/docs-shell/head";
import type { PresetPageData } from "@internal/docs-shell/preset-loader";
import { loadPresetPage } from "@internal/docs-shell/preset-loader";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function Preset() {
  const { name } = Route.useLoaderData();

  return (
    <DocsLayout>
      <PresetPage name={name} />
    </DocsLayout>
  );
}

export const Route = createFileRoute("/presets/$name")({
  component: Preset,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          description: loaderData.description,
          path: `/presets/${loaderData.name}`,
          site: siteConfig.id,
          title: loaderData.name,
        })
      : {},
  // The context is typed by hand: inferred, a loader that reads it loops back through `Route` and loses its data type.
  loader: ({ params }: { readonly params: { readonly name: string } }): PresetPageData => loadPresetPage(params.name),
});
