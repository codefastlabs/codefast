import { readPresetReference } from "@internal/docs-capture/reference-files";
import type { Plugin } from "vite";

import { PRESETS_PATH, presetUrl } from "#data/preset-paths";

/** The id of the module that serves a typescript-config site's preset reference. */
const PRESETS_MODULE_ID = "virtual:docs-shell/presets";

const RESOLVED_ID = `\0${PRESETS_MODULE_ID}`;

/**
 * The URL paths of a site's presets index and preset pages, in reference order; empty without a reference.
 *
 * @since 0.0.1
 */
export function presetPaths(docsDir: string): Array<string> {
  const reference = readPresetReference(docsDir);

  return reference === undefined
    ? []
    : [PRESETS_PATH, ...reference.data.presets.map((preset) => presetUrl(preset.name))];
}

/**
 * Serves `virtual:docs-shell/presets`: the preset reference, or `null` on a site whose package has none.
 *
 * @since 0.0.1
 */
export function docsPresets(options: { readonly docsDir: string }): Plugin {
  return {
    load(id) {
      if (id !== RESOLVED_ID) {
        return undefined;
      }

      const reference = readPresetReference(options.docsDir);

      for (const file of reference?.files ?? []) {
        this.addWatchFile(file);
      }

      return `export const presetReference = ${JSON.stringify(reference?.data ?? null)};`;
    },
    name: "docs-shell-presets",
    resolveId(id) {
      return id === PRESETS_MODULE_ID ? RESOLVED_ID : undefined;
    },
  };
}
