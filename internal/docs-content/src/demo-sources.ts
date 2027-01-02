import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { readRegions, regionOf } from "@internal/docs-capture/regions";
import type { Code, Root } from "mdast";
import { toString as mdastToString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

import { expressionAttribute, stringProp } from "#literal-props";
import type { ShownRegion } from "#vocabulary";

/**
 * Options for {@link remarkDemoSources}.
 *
 * @since 0.0.1
 */
export interface DemoSourcesOptions {
  /** Absolute path of the folder that holds the demos, one file each: {@link demoFile}. */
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
 *
 * @since 0.0.1
 */
export function readDemoSource(demosDir: string, name: string, region?: string): string {
  const file = demoFile(demosDir, name);
  const source = readFileSync(file, "utf8");

  return region === undefined ? readRegions(source).whole : regionOf(source, region, `Demo file "${name}"`);
}

/**
 * The languages of the demo files that hold no TypeScript, each also the file's extension.
 */
const DATA_LANGS = ["jsonc", "css"] as const;

type DemoLang = (typeof DATA_LANGS)[number] | "tsx";

/**
 * The language a demo file is fenced and highlighted as: `jsonc` for a config, `css` for a stylesheet, `tsx` for any
 * other.
 *
 * @since 0.0.1
 */
export function demoLang(file: string): DemoLang {
  return DATA_LANGS.find((lang) => file.endsWith(`.${lang}`)) ?? "tsx";
}

/**
 * The languages demo sources are highlighted in.
 *
 * @since 0.0.1
 */
export const DEMO_SOURCE_LANGS: ReadonlyArray<DemoLang> = ["tsx", ...DATA_LANGS];

/**
 * Resolves a demo name to its file: the component `<name>.tsx`, or else the module `<name>.ts`, or else the config
 * `<name>.jsonc`, or else the stylesheet `<name>.css`.
 *
 * @since 0.0.1
 */
export function demoFile(demosDir: string, name: string): string {
  const candidates = ["tsx", "ts", ...DATA_LANGS].map((extension) => path.join(demosDir, `${name}.${extension}`));

  return candidates.find((candidate) => existsSync(candidate)) ?? path.join(demosDir, `${name}.ts`);
}

/**
 * Adds each demo tag's source at build time: a `code` prop for copying, and a fenced child that Shiki highlights; a
 * `ComponentSource` with `region` gets that region's, and a `Demo` its `source` file's, and nothing when it names none.
 * A `Demo` also gets each region its source file marks, as a `regions` prop and one more fence per region, in order. A
 * `ComponentPreview` gets the text of the heading above it as `heading`, so its controls can name which demo they switch.
 *
 * @remarks
 * Runs after the guard, so the shown code is always a file in the repository, which its own check covers, never text
 * written into the page.
 *
 * @since 0.0.1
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

      const lang = demoLang(sourceFile);

      element.children = [fence(code, lang)];

      if (element.name === "Demo") {
        const regions: Array<ShownRegion> = [...readRegions(readFileSync(sourceFile, "utf8")).regions].map(
          ([regionName, regionCode]) => ({ code: regionCode, name: regionName }),
        );

        if (regions.length > 0) {
          element.attributes.push(expressionAttribute("regions", regions));
          element.children.push(...regions.map((shown) => fence(shown.code, lang)));
        }
      }
    });
  };
}

function fence(code: string, lang: string): Code {
  return { lang, meta: null, type: "code", value: code };
}
