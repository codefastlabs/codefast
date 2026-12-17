import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Code, Root } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

import { stringProp } from "#literal-props";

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
 * Reads a demo's source from its file.
 */
export function readDemoSource(demosDir: string, name: string): string {
  return readFileSync(demoFile(demosDir, name), "utf8").trimEnd();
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
 * `Demo` gets its `source` file's, and nothing when it names none.
 *
 * @remarks
 * Runs after the guard, so the shown code is always the file `tsc` checks, never text written into the page.
 */
export function remarkDemoSources(options: DemoSourcesOptions) {
  return (tree: Root, file: VFile): void => {
    visit(tree, "mdxJsxFlowElement", (element: MdxJsxFlowElement) => {
      if (element.name !== "ComponentPreview" && element.name !== "ComponentSource" && element.name !== "Demo") {
        return;
      }

      // A `Demo` shows the code of the file its `source` names, if any; the other tags, their own.
      const name = element.name === "Demo" ? stringProp(element, "source") : (stringProp(element, "name") ?? "");

      if (name === undefined) {
        return;
      }

      const sourceFile = demoFile(options.demosDir, name);
      const code = readDemoSource(options.demosDir, name);

      options.onDependency?.(sourceFile, file.path);

      element.attributes.push({ name: "code", type: "mdxJsxAttribute", value: code });

      if (element.name !== "ComponentPreview") {
        const shown = path.relative(options.displayRoot, sourceFile).split(path.sep).join("/");

        element.attributes.push({ name: "path", type: "mdxJsxAttribute", value: shown });
      }

      const fence: Code = { lang: DEMO_SOURCE_LANG, meta: null, type: "code", value: code };

      element.children = [fence];
    });
  };
}
