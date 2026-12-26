import { join } from "node:path";

import tailwindcss from "@tailwindcss/postcss";
import postcss from "postcss";
import type { Root } from "postcss";

const cssDirectory = join(import.meta.dirname, "../../../src/css");

/** Compiles the preset, which scans the package's own source, as an app's Tailwind would, with the palettes given. */
async function compilePreset(palettes: ReadonlyArray<string> = []): Promise<Root> {
  const imports = [...palettes.map((palette) => `./themes/${palette}.css`), "./preset.css"];
  const entry = [
    '@import "tailwindcss" source(none);',
    ...imports.map((file) => `@import "${file}";`),
    // The preset scans `dist/` too, where an older build may still hold a class the source has dropped.
    '@source not "../../dist";',
  ].join("\n");
  const { root } = await postcss([tailwindcss()]).process(entry, { from: join(cssDirectory, "app.css") });

  return root;
}

/** Puts the compiled preset in the document, so `getComputedStyle` answers for the package's classes as a browser does. */
async function addStylesheet(): Promise<void> {
  const style = document.createElement("style");

  style.textContent = (await compilePreset(["neutral"])).toString();
  document.head.append(style);
}

export { addStylesheet, compilePreset };
