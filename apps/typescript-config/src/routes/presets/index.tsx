import { DocsLayout } from "@internal/docs-shell/components/docs-layout";
import { PresetsIndexPage } from "@internal/docs-shell/components/presets/presets-index-page";
import { pageHead } from "@internal/docs-shell/head";
import { loadPresetsIndex } from "@internal/docs-shell/preset-loader";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function PresetsIndex() {
  return (
    <DocsLayout>
      <PresetsIndexPage />
    </DocsLayout>
  );
}

export const Route = createFileRoute("/presets/")({
  component: PresetsIndex,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({ description: loaderData.description, path: "/presets", site: siteConfig.id, title: "Presets" })
      : {},
  loader: () => loadPresetsIndex(),
});
