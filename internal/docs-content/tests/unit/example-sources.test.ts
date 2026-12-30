import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import type { Code, Root } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
import { VFile } from "vfile";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { readExample, remarkExampleSources } from "#example-sources";

const SOURCE = [
  'import { token } from "@codefast/di";',
  "",
  "function main(): void {",
  "  // #region setup",
  '  const greeting = token<string>("greeting");',
  "  console.log(greeting);",
  "  // #endregion",
  "}",
  "",
  "main();",
  "",
].join("\n");

describe("readExample", () => {
  let examplesDir: string;

  beforeEach(() => {
    examplesDir = mkdtempSync(path.join(tmpdir(), "docs-content-examples-"));
    mkdirSync(path.join(examplesDir, "01-first"));
    writeFileSync(path.join(examplesDir, "01-first", "main.ts"), SOURCE);
    writeFileSync(path.join(examplesDir, "01-first", "output.txt"), "\n  greeting\n");
    mkdirSync(path.join(examplesDir, "02-layers", "composition"), { recursive: true });
    writeFileSync(path.join(examplesDir, "02-layers", "main.ts"), 'import "./composition/bootstrap";\n');
    writeFileSync(path.join(examplesDir, "02-layers", "composition", "bootstrap.ts"), SOURCE);
    writeFileSync(path.join(examplesDir, "02-layers", "output.txt"), "booted\n");
  });

  afterEach(() => {
    rmSync(examplesDir, { force: true, recursive: true });
  });

  it("shows the whole file without its region markers", () => {
    const example = readExample(examplesDir, "01-first", path.dirname(examplesDir));

    const [entry] = example.files;

    expect(example.files).toHaveLength(1);
    expect(entry?.path).toBe("main.ts");
    expect(entry?.code).not.toContain("#region");
    expect(entry?.code).not.toContain("#endregion");
    expect(entry?.code).toContain('const greeting = token<string>("greeting");');
    expect(example.output).toBe("  greeting");
    expect(example.run).toBe(`npx tsx -C source ${path.basename(examplesDir)}/01-first/main.ts`);
  });

  it("shows a region dedented", () => {
    const example = readExample(examplesDir, "01-first", path.dirname(examplesDir), "setup");

    expect(example.files[0]?.code).toBe('const greeting = token<string>("greeting");\nconsole.log(greeting);');
    expect(example.region).toBe("setup");
  });

  it("shows every file of an example that spans folders, the entry first and each without region markers", () => {
    const example = readExample(examplesDir, "02-layers", path.dirname(examplesDir));

    expect(example.files.map((file) => file.path)).toEqual(["main.ts", "composition/bootstrap.ts"]);
    expect(example.files[1]?.code).not.toContain("#region");
    expect(example.path).toBe(`${path.basename(examplesDir)}/02-layers`);
  });

  it("fails on a region the file does not mark", () => {
    expect(() => readExample(examplesDir, "01-first", path.dirname(examplesDir), "missing")).toThrow(/missing/);
  });
});

describe("remarkExampleSources", () => {
  let examplesDir: string;

  beforeEach(() => {
    examplesDir = mkdtempSync(path.join(tmpdir(), "docs-content-examples-"));
    mkdirSync(path.join(examplesDir, "02-layers", "composition"), { recursive: true });
    writeFileSync(path.join(examplesDir, "02-layers", "main.ts"), 'import "./composition/bootstrap";\n');
    writeFileSync(path.join(examplesDir, "02-layers", "composition", "bootstrap.ts"), "export {};\n");
    writeFileSync(path.join(examplesDir, "02-layers", "output.txt"), "booted\n");
  });

  afterEach(() => {
    rmSync(examplesDir, { force: true, recursive: true });
  });

  it("injects the files as one prop and gives each its own fence, in the same order", () => {
    const element: MdxJsxFlowElement = {
      attributes: [{ name: "name", type: "mdxJsxAttribute", value: "02-layers" }],
      children: [],
      name: "Example",
      type: "mdxJsxFlowElement",
    };
    const tree: Root = { children: [element], type: "root" };

    remarkExampleSources({ displayRoot: examplesDir, examplesDir })(tree, new VFile({ path: "page.mdx" }));

    const files = element.attributes.find((attribute) => "name" in attribute && attribute.name === "files");
    const fences = element.children as Array<Code>;

    expect(files?.value).toMatchObject({ type: "mdxJsxAttributeValueExpression" });
    expect(JSON.parse(typeof files?.value === "object" && files.value !== null ? files.value.value : "")).toEqual([
      { code: 'import "./composition/bootstrap";', path: "main.ts" },
      { code: "export {};", path: "composition/bootstrap.ts" },
    ]);
    expect(fences.map((fence) => fence.value)).toEqual(['import "./composition/bootstrap";', "export {};"]);
  });

  it("marks the example quoted on every page but its own", () => {
    const quotedOn = (pagePath: string): boolean => {
      const element: MdxJsxFlowElement = {
        attributes: [{ name: "name", type: "mdxJsxAttribute", value: "02-layers" }],
        children: [],
        name: "Example",
        type: "mdxJsxFlowElement",
      };

      remarkExampleSources({ displayRoot: examplesDir, examplesDir })(
        { children: [element], type: "root" },
        new VFile({ path: pagePath }),
      );

      return element.attributes.some((attribute) => "name" in attribute && attribute.name === "quoted");
    };

    expect(quotedOn("/docs/en/examples/basics/02-layers.mdx")).toBe(false);
    expect(quotedOn("/docs/en/guides/how-to/layers.mdx")).toBe(true);
  });
});
