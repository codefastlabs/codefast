/** Adds an example's code and captured output to each `<Example>` tag at build time. */

import { existsSync } from "node:fs";
import path from "node:path";

import { readCapturedExample } from "@internal/docs-capture/node-examples";
import type { Code, Root } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

import { stringProp } from "#literal-props";

/**
 * The language example sources are fenced and highlighted as.
 */
export const EXAMPLE_SOURCE_LANG = "ts";

/**
 * Options for {@link remarkExampleSources}.
 */
export interface ExampleSourcesOptions {
  /** Path shown paths are made relative to, usually the repository root. */
  readonly displayRoot: string;
  /** Absolute path of the folder that holds one folder per example. */
  readonly examplesDir: string;
  /** Called with each file a page reads, so a dev server can recompile the page when it changes. */
  readonly onDependency?: ((file: string, pageFile: string) => void) | undefined;
}

/**
 * An example as a page shows it: the code (whole, or one region) and the output captured beside it.
 */
export interface ShownExample {
  readonly code: string;
  readonly output: string;
  /** The example's folder, relative to the display root. */
  readonly path: string;
  /** The walkthrough beside the example, relative to the display root, when it has one. */
  readonly readme?: string | undefined;
  readonly region?: string | undefined;
}

/**
 * Reads an example and, when `region` is given, the lines between its `// #region <name>` and `// #endregion` markers.
 *
 * @throws Error when the example, its captured output or the region is missing.
 */
export function readExample(examplesDir: string, name: string, displayRoot: string, region?: string): ShownExample {
  const captured = readCapturedExample(examplesDir, name, displayRoot);
  const readmeFile = path.join(examplesDir, name, "README.md");

  return {
    code: region === undefined ? stripRegionMarkers(captured.source) : regionOf(captured.source, region, name),
    // The console helper opens with a blank line before its banner; a page starts the output at the banner.
    output: captured.output.replace(/^\n+/, "").trimEnd(),
    path: path.dirname(captured.sourcePath),
    readme: existsSync(readmeFile) ? path.relative(displayRoot, readmeFile).split(path.sep).join("/") : undefined,
    region,
  };
}

const REGION_START = /^\s*\/\/ #region (\S+)\s*$/;
const REGION_END = /^\s*\/\/ #endregion\b/;

function stripRegionMarkers(source: string): string {
  return source
    .split("\n")
    .filter((line) => !REGION_START.test(line) && !REGION_END.test(line))
    .join("\n")
    .trimEnd();
}

function regionOf(source: string, region: string, name: string): string {
  const lines = source.split("\n");
  const start = lines.findIndex((line) => REGION_START.exec(line)?.[1] === region);
  const end = lines.findIndex((line, index) => index > start && REGION_END.test(line));

  if (start === -1 || end === -1) {
    throw new Error(`Example "${name}" has no region "${region}" (// #region ${region} … // #endregion)`);
  }

  const body = lines.slice(start + 1, end);
  const indent = Math.min(
    ...body.filter((line) => line.trim() !== "").map((line) => /^\s*/.exec(line)?.[0].length ?? 0),
  );

  return body
    .map((line) => line.slice(indent))
    .join("\n")
    .trim();
}

/**
 * Adds each `<Example>`'s code, output and paths as props, and a fenced child that Shiki highlights.
 *
 * @remarks
 * Runs after the guard, so the shown code is always the checked file and the output always the committed capture.
 */
export function remarkExampleSources(options: ExampleSourcesOptions) {
  return (tree: Root, file: VFile): void => {
    visit(tree, "mdxJsxFlowElement", (element: MdxJsxFlowElement) => {
      if (element.name !== "Example") {
        return;
      }

      const name = stringProp(element, "name") ?? "";
      const shown = readExample(options.examplesDir, name, options.displayRoot, stringProp(element, "region"));

      options.onDependency?.(path.join(options.examplesDir, name), file.path);

      for (const [prop, value] of Object.entries({
        code: shown.code,
        output: shown.output,
        path: shown.path,
        readme: shown.readme,
      })) {
        if (value !== undefined) {
          element.attributes.push({ name: prop, type: "mdxJsxAttribute", value });
        }
      }

      const fence: Code = { lang: EXAMPLE_SOURCE_LANG, meta: null, type: "code", value: shown.code };

      element.children = [fence];
    });
  };
}
