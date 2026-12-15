/** Adds an example's code and captured output to each `<Example>` tag at build time. */

import { existsSync } from "node:fs";
import path from "node:path";

import { readCapturedExample } from "@internal/docs-capture/node-examples";
import type { Program } from "estree";
import { valueToEstree } from "estree-util-value-to-estree";
import type { Code, Root } from "mdast";
import type { MdxJsxAttribute, MdxJsxFlowElement } from "mdast-util-mdx";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

import { stringProp } from "#literal-props";
import type { ExampleFile } from "#vocabulary";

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
 * An example as a page shows it: its code files (the entry whole or one region of it) and the output captured beside it.
 */
export interface ShownExample {
  /** The entry first, then the example's other code files. */
  readonly files: ReadonlyArray<ExampleFile>;
  readonly output: string;
  /** The example's folder, relative to the display root. */
  readonly path: string;
  /** The walkthrough beside the example, relative to the display root, when it has one. */
  readonly readme?: string | undefined;
  readonly region?: string | undefined;
}

/**
 * Reads an example's code files and output; with `region`, the entry shows only the lines between its
 * `// #region <name>` and `// #endregion` markers, and every other file is shown whole.
 *
 * @throws Error when the example, its captured output or the region is missing.
 */
export function readExample(examplesDir: string, name: string, displayRoot: string, region?: string): ShownExample {
  const captured = readCapturedExample(examplesDir, name, displayRoot);
  const readmeFile = path.join(examplesDir, name, "README.md");

  return {
    files: captured.files.map((file, index) => ({
      code: index === 0 && region !== undefined ? regionOf(file.source, region, name) : stripRegionMarkers(file.source),
      path: file.path,
    })),
    // The console helper opens with a blank line before its banner; a page starts the output at the banner.
    output: captured.output.replace(/^\n+/, "").trimEnd(),
    path: captured.folder,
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
 * Whether the page in `pageFile` quotes example `name` rather than presenting it: an example is presented, run and
 * captured, only on its own page, the `.mdx` file named after its folder.
 */
export function quotesExample(pageFile: string, name: string): boolean {
  return path.basename(pageFile, ".mdx") !== name;
}

/**
 * Adds each `<Example>`'s files, output and paths as props, `quoted` on a page other than its own, and one fenced
 * child per file, in the same order, that Shiki highlights.
 *
 * @remarks
 * Runs after the guard, so the shown code is always the checked files and the output always the committed capture.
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

      element.attributes.push(expressionAttribute("files", shown.files));

      if (quotesExample(file.path, name)) {
        element.attributes.push(expressionAttribute("quoted", true));
      }

      for (const [prop, value] of Object.entries({
        output: shown.output,
        path: shown.path,
        readme: shown.readme,
      })) {
        if (value !== undefined) {
          element.attributes.push({ name: prop, type: "mdxJsxAttribute", value });
        }
      }

      element.children = shown.files.map((shownFile): Code => ({
        lang: EXAMPLE_SOURCE_LANG,
        meta: null,
        type: "code",
        value: shownFile.code,
      }));
    });
  };
}

/**
 * A JSX attribute whose value is a JSON-like literal, written as the expression MDX compiles it from.
 */
function expressionAttribute(name: string, value: unknown): MdxJsxAttribute {
  const program: Program = {
    body: [{ expression: valueToEstree(value), type: "ExpressionStatement" }],
    sourceType: "module",
    type: "Program",
  };

  return {
    name,
    type: "mdxJsxAttribute",
    value: { data: { estree: program }, type: "mdxJsxAttributeValueExpression", value: JSON.stringify(value) },
  };
}
