import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Plugin } from "vite";

import { PRESETS_PATH, presetUrl } from "#preset-paths";

/**
 * The id of the module that serves a typescript-config site's preset reference.
 *
 * @since 0.0.1
 */
export const PRESETS_MODULE_ID = "virtual:docs-shell/presets";

const RESOLVED_ID = `\0${PRESETS_MODULE_ID}`;

/**
 * The file name of a package's preset reference, beside its pages in `docs/`; `docs-capture` writes it.
 *
 * @since 0.0.1
 */
export const PRESETS_FILE = "presets.json";

interface PresetName {
  readonly name: string;
}

/**
 * The URL paths of a site's presets index and preset pages, in reference order; empty without a reference.
 *
 * @since 0.0.1
 */
export function presetPaths(docsDir: string): Array<string> {
  const file = path.join(docsDir, PRESETS_FILE);

  if (!existsSync(file)) {
    return [];
  }

  const { presets } = JSON.parse(readFileSync(file, "utf8")) as { readonly presets: ReadonlyArray<PresetName> };

  return [PRESETS_PATH, ...presets.map((preset) => presetUrl(preset.name))];
}

/**
 * Serves `virtual:docs-shell/presets`: the preset reference, or `null` on a site whose package has none.
 *
 * @since 0.0.1
 */
export function docsPresets(options: { readonly docsDir: string }): Plugin {
  const file = path.join(options.docsDir, PRESETS_FILE);

  return {
    load(id) {
      if (id !== RESOLVED_ID) {
        return undefined;
      }

      if (!existsSync(file)) {
        return "export const presetReference = null;";
      }

      this.addWatchFile(file);

      return `export const presetReference = ${readFileSync(file, "utf8")};`;
    },
    name: "docs-shell-presets",
    resolveId(id) {
      return id === PRESETS_MODULE_ID ? RESOLVED_ID : undefined;
    },
  };
}
