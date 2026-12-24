import type { JSX } from "react";
import { presetReference } from "virtual:docs-shell/presets";

import { DocsFrame } from "#components/docs-frame";
import type { IndexGroup } from "#components/filtered-index";
import { FilteredIndex } from "#components/filtered-index";
import { githubEditUrl } from "#github";
import type { ListedPreset } from "#preset-loader";
import { presetList } from "#preset-loader";

const OVERLAYS = { id: "overlays", title: "Overlays" };

function items(presets: ReadonlyArray<ListedPreset>): IndexGroup["items"] {
  return presets.map((preset) => ({
    chips: [],
    summary: preset.description,
    summaryText: preset.description,
    title: preset.name,
    url: preset.url,
  }));
}

/**
 * The presets index: every preset with its one-line description, then the build overlays under their own heading, and
 * a filter; "Edit on GitHub" opens the manifest that exports the presets.
 *
 * @since 0.0.1
 */
export function PresetsIndexPage(): JSX.Element | null {
  if (presetReference === null) {
    return null;
  }

  const list = presetList();
  const overlays = list.filter((preset) => preset.overlays !== undefined);
  const groups: ReadonlyArray<IndexGroup> = [
    { id: "presets", items: items(list.filter((preset) => preset.overlays === undefined)), label: "Presets" },
    ...(overlays.length === 0 ? [] : [{ ...OVERLAYS, items: items(overlays) }]),
  ];

  return (
    <DocsFrame
      crumbs={{ section: [], title: "Presets" }}
      editUrl={githubEditUrl(presetReference.source)}
      section="Presets"
      toc={overlays.length === 0 ? [] : [{ depth: 2 as const, ...OVERLAYS }]}
    >
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">Presets</h1>
        <p className="text-lg text-pretty text-muted-foreground">
          Every preset the package exports. Each page shows how to use it, the options it sets, and every option a
          project gets from it.
        </p>
      </header>
      <FilteredIndex
        caption="Captured from the preset JSON by docs-capture"
        emptyNoun="preset"
        explain="The filter reads names and summaries."
        groups={groups}
        label="Filter presets"
        // An overlay is a file the package exports, not a preset, so the count is of files.
        noun={["file", "files"]}
        placeholder="Name or word, like react"
      />
    </DocsFrame>
  );
}
