import path from "node:path";

import { extractPackage } from "#extract";
import { buildReference } from "#reference";

const packageDir = path.join(import.meta.dirname, "fixtures/shapes");
const extracted = extractPackage({ packageDir, repoRoot: packageDir });

function symbolNamed(name: string) {
  const symbol = extracted.symbols.find((candidate) => candidate.name === name);

  if (symbol === undefined) {
    throw new Error(`no symbol ${name}`);
  }

  return symbol;
}

describe("extractPackage", () => {
  it("reads every export of the root entry from dist", () => {
    expect(extracted).toMatchObject({ name: "@fixture/shapes", version: "1.2.3" });
    expect(extracted.symbols.map((symbol) => symbol.name).toSorted()).toEqual(["Named", "Shape", "Square", "area"]);
    expect(symbolNamed("area")).toMatchObject({ declaredIn: "dist/shape.d.ts", kinds: ["function"], module: "shape" });
  });

  it("parses the comment with TSDoc", () => {
    const { comment } = symbolNamed("area");

    expect(comment.summary).toEqual([
      { content: [{ kind: "text", text: "Computes the area of a square." }], kind: "paragraph" },
    ]);
    expect(comment.params.map((param) => param.name)).toEqual(["square"]);
    expect(comment.returns).toEqual([
      {
        content: [
          { kind: "text", text: "The area, in square " },
          { kind: "code", text: "px" },
          { kind: "text", text: "." },
        ],
        kind: "paragraph",
      },
    ]);
    expect(comment.throws).toHaveLength(1);
    expect(comment.examples[0]).toEqual([{ code: 'area({ name: "a", side: 2 });', kind: "code", language: "ts" }]);
    expect(symbolNamed("Square").comment).toMatchObject({ since: "1.1.0" });
  });

  it("lists own members first, then inherited ones the package declares, and collapses a large interface", () => {
    const square = symbolNamed("Square");

    expect(square.members.map((member) => [member.name, member.inheritedFrom ?? null])).toEqual([
      ["side", null],
      ["label", null],
      ["scale", null],
      ["rotate", null],
      ["name", "Named"],
    ]);
    expect(square.members.find((member) => member.name === "label")).toMatchObject({
      kind: "property",
      optional: true,
      type: "string",
    });
    expect(square.members.find((member) => member.name === "scale")).toMatchObject({
      kind: "method",
      parameters: "factor",
      type: "Square",
    });
    expect(square.members.find((member) => member.name === "name")).toMatchObject({
      readonly: true,
      signature: "readonly name: string",
      summary: [{ content: [{ kind: "text", text: "The shape's name." }], kind: "paragraph" }],
    });
    expect(square.signature).toBe("interface Square extends Named, Iterable<number> { … }");
    expect(symbolNamed("Named").signature).toBe("interface Named {\n  readonly name: string;\n}");
  });

  it("joins a type and a value of one name", () => {
    expect(symbolNamed("Shape")).toMatchObject({ kinds: ["interface", "const"] });
    expect(symbolNamed("Shape").signature).toMatch(/^interface Shape \{[^]*\}\ndeclare const Shape: \{/);
    expect(symbolNamed("area").signature).toBe("declare function area(square: Square): number;");
  });

  it("maps a declaration to its source line through the declaration map", () => {
    expect(symbolNamed("Named").source).toEqual({ line: 1, path: "src/shape.ts" });
  });

  it("names what each export is imported from: the first entry that exports it", () => {
    const { symbols } = extractPackage({ entries: [".", "./units"], packageDir, repoRoot: packageDir });
    const importPaths = Object.fromEntries(symbols.map((symbol) => [symbol.name, symbol.importPath]));

    expect(importPaths).toMatchObject({ Shape: "@fixture/shapes", Unit: "@fixture/shapes/units" });
  });

  it("lists the members of an object type, and leaves out an @internal export", () => {
    const { symbols } = extractPackage({ entries: ["./units"], packageDir, repoRoot: packageDir });

    expect(symbols.map((symbol) => symbol.name).toSorted()).toEqual(["ConvertOptions", "Shape", "Unit"]);
    expect(symbols.find((symbol) => symbol.name === "ConvertOptions")?.members).toMatchObject([
      { inheritedFrom: undefined, kind: "property", name: "to", optional: true, readonly: true },
    ]);
  });

  it("fails on an entry that was not built", () => {
    expect(() => extractPackage({ entries: ["./missing"], packageDir, repoRoot: packageDir })).toThrow(
      /no "types" target for the ".\/missing" export/,
    );
  });
});

describe("buildReference", () => {
  it("places exports by module and by name, explicit names first", async () => {
    const reference = await buildReference(
      {
        categories: [
          {
            pages: [
              { description: "Area.", exports: ["area"], slug: "area", title: "Area" },
              { description: "Shapes.", modules: ["shape"], slug: "shapes", title: "Shapes" },
            ],
            title: "Core",
          },
        ],
      },
      extracted,
      (code) => Promise.resolve(`<pre>${code.length}</pre>`),
    );

    expect(reference.index).toMatchObject({
      categories: [{ pages: [{ exports: ["area"] }, { exports: ["Shape", "Named", "Square"] }], title: "Core" }],
      packageName: "@fixture/shapes",
      version: "1.2.3",
    });
    expect(reference.pages[0]?.symbols[0]?.signatureHtml).toMatch(/^<pre>\d+<\/pre>$/);
    expect(reference.pages[1]?.symbols[0]).not.toHaveProperty("module");
  });

  it("lists a page's runtime values before its types in the overview, keeping page order", async () => {
    const reference = await buildReference(
      {
        categories: [
          {
            pages: [
              {
                description: "All.",
                exports: ["Named", "Square", "area"],
                modules: ["shape"],
                slug: "all",
                title: "All",
              },
            ],
            title: "Core",
          },
        ],
      },
      extracted,
    );

    expect(reference.index.categories[0]?.pages[0]?.exports).toEqual(["area", "Shape", "Named", "Square"]);
    expect(reference.index.categories[0]?.pages[0]?.leading).toEqual(["area", "Shape", "Named", "Square"]);
    expect(reference.pages[0]?.symbols.map((symbol) => symbol.name)).toEqual(["Named", "Square", "area", "Shape"]);
  });

  it("leads a page's overview row with the exports the outline picks, and only with its own", async () => {
    const outline = (leading: ReadonlyArray<string>) => ({
      categories: [
        {
          pages: [
            {
              description: "All.",
              exports: ["Named", "Square", "area"],
              leading,
              modules: ["shape"],
              slug: "all",
              title: "All",
            },
          ],
          title: "Core",
        },
      ],
    });

    const reference = await buildReference(outline(["Square", "area"]), extracted);

    expect(reference.index.categories[0]?.pages[0]?.leading).toEqual(["Square", "area"]);
    await expect(buildReference(outline(["Circle"]), extracted)).rejects.toThrow(
      'page "all" leads with Circle, which it does not export',
    );
  });

  it("names every unplaced, doubly placed or missing export", async () => {
    await expect(
      buildReference(
        {
          categories: [
            {
              pages: [
                { description: "A.", exports: ["area", "nope"], slug: "a", title: "A" },
                { description: "B.", exports: ["area"], slug: "b", title: "B" },
              ],
              title: "Core",
            },
          ],
        },
        extracted,
      ),
    ).rejects.toThrow(
      /"nope" is on page "a" but @fixture\/shapes does not export it[\s\S]*"area" is placed on both "a" and "b"[\s\S]*"Named" \(declared in dist\/shape.d.ts\) is on no page/,
    );
  });
});
