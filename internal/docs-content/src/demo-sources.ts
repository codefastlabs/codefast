import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Code, Root } from "mdast";
import { toString as mdastToString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

import { expressionAttribute, stringProp } from "#literal-props";
import { readRegions, regionOf } from "#regions";
import type { ShownRegion } from "#vocabulary";

/**
 * Options for {@link remarkDemoSources}.
 */
export interface DemoSourcesOptions {
  /** Absolute path of the folder that holds `<name>.tsx` and `<name>.ts` demos. */
  readonly demosDir: string;
  /** Path the shown file name is made relative to, usually the repository root. */
  readonly displayRoot: string;
  /** Called with each demo file a page reads, so a dev server can recompile the page when it changes. */
  readonly onDependency?: ((demoFile: string, pageFile: string) => void) | undefined;
}

/**
 * Reads a demo's source from its file, without its region markers; with `region`, that region alone.
 *
 * @throws Error when the file marks no such region.
 */
export function readDemoSource(demosDir: string, name: string, region?: string): string {
  const file = demoFile(demosDir, name);
  const source = readFileSync(file, "utf8");

  return region === undefined ? readRegions(source).whole : regionOf(source, region, `Demo file "${name}"`);
}

/**
 * The language demo sources are fenced and highlighted as: the only code a page can show.
 */
export const DEMO_SOURCE_LANG = "tsx";

/**
 * Resolves a demo name to its file: the component `<name>.tsx`, or else the module `<name>.ts`.
 */
export function demoFile(demosDir: string, name: string): string {
  const component = path.join(demosDir, `${name}.tsx`);

  return existsSync(component) ? component : path.join(demosDir, `${name}.ts`);
}

/**
 * Adds each demo tag's source at build time: a `code` prop for copying, and a fenced child that Shiki highlights; a
 * `ComponentSource` with `region` gets that region's, and a `Demo` its `source` file's, and nothing when it names none.
 * A `Demo` also gets each region its source file marks, as a `regions` prop and one more fence per region, in order. A
 * `ComponentPreview` gets the text of the heading above it as `heading`, so its controls can name which demo they switch.
 *
 * @remarks
 * Runs after the guard, so the shown code is always the file `tsc` checks, never text written into the page.
 */
export function remarkDemoSources(options: DemoSourcesOptions) {
  return (tree: Root, file: VFile): void => {
    let heading: string | undefined;

    visit(tree, (element) => {
      if (element.type === "heading") {
        heading = mdastToString(element);

        return;
      }

      if (element.type !== "mdxJsxFlowElement") {
        return;
      }

      if (element.name !== "ComponentPreview" && element.name !== "ComponentSource" && element.name !== "Demo") {
        return;
      }

      // A `Demo` shows the code of the file its `source` names, if any; the other tags, their own.
      const name = element.name === "Demo" ? stringProp(element, "source") : (stringProp(element, "name") ?? "");

      if (name === undefined) {
        return;
      }

      const sourceFile = demoFile(options.demosDir, name);
      const region = element.name === "ComponentSource" ? stringProp(element, "region") : undefined;
      const code = readDemoSource(options.demosDir, name, region);

      options.onDependency?.(sourceFile, file.path);

      element.attributes.push({ name: "code", type: "mdxJsxAttribute", value: code });

      if (element.name !== "ComponentPreview") {
        const shown = path.relative(options.displayRoot, sourceFile).split(path.sep).join("/");

        element.attributes.push({ name: "path", type: "mdxJsxAttribute", value: shown });
      } else if (heading !== undefined) {
        element.attributes.push({ name: "heading", type: "mdxJsxAttribute", value: heading });
      }

      element.children = [fence(code)];

      if (element.name === "Demo") {
        const regions: Array<ShownRegion> = [...readRegions(readFileSync(sourceFile, "utf8")).regions].map(
          ([regionName, regionCode]) => ({ code: regionCode, name: regionName }),
        );

        if (regions.length > 0) {
          element.attributes.push(expressionAttribute("regions", regions));
          element.children.push(...regions.map((shown) => fence(shown.code)));
        }
      }
    });
  };
}

function fence(code: string): Code {
  return { lang: DEMO_SOURCE_LANG, meta: null, type: "code", value: code };
}
