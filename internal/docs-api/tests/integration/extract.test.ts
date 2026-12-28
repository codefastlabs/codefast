import path from "node:path";

import { extractPackage } from "#extract";
import { buildReference } from "#reference";

const packageDir = path.join(import.meta.dirname, "fixtures/shapes");
const extracted = extractPackage({ packageDir, repoRoot: packageDir });
const wrappedDir = path.join(import.meta.dirname, "fixtures/wrapped");
const wrapped = extractPackage({ packageDir: wrappedDir, repoRoot: wrappedDir });
const cratesDir = path.join(import.meta.dirname, "fixtures/crates");
const crates = extractPackage({ packageDir: cratesDir, repoRoot: cratesDir });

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
    expect(comment.throws).toEqual([
      {
        content: [{ content: [{ kind: "text", text: "when the side is negative." }], kind: "paragraph" }],
        name: "RangeError",
      },
    ]);
    expect(comment.examples[0]).toEqual([{ code: 'area({ name: "a", side: 2 });', kind: "code", language: "ts" }]);
    expect(symbolNamed("Square").comment).toMatchObject({ since: "1.1.0" });
  });

  it("lists own members first, then inherited ones the package declares", () => {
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
      signature: "scale(factor: number): Square",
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

  it("names the subpath of an export's own module with `subpaths`, else the first that passes it on, else the entry", () => {
    const { symbols } = extractPackage({ entries: [".", "./units"], packageDir, repoRoot: packageDir, subpaths: true });
    const importPaths = Object.fromEntries(symbols.map((symbol) => [symbol.name, symbol.importPath]));

    // No subpath publishes `dist/shape.d.ts`: `./units` passes `Shape` on, and only the root has `area`.
    expect(importPaths).toMatchObject({
      Shape: "@fixture/shapes/units",
      Unit: "@fixture/shapes/units",
      area: "@fixture/shapes",
    });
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

describe("extractPackage on what a declaration says", () => {
  const crateNamed = (name: string) => crates.symbols.find((symbol) => symbol.name === name);
  const sentence = (text: string) => [{ content: [{ kind: "text", text }], kind: "paragraph" }];

  it("reads what the comment of a member says, each overload's own", () => {
    const crate = crateNamed("Crate");

    expect(crate?.comment.typeParams).toEqual([{ content: sentence("What it holds."), name: "Value" }]);
    expect(crate?.members.map(({ inheritedFrom, name }) => [name, inheritedFrom ?? null])).toEqual([
      ["size", null],
      ["put", null],
      ["put", null],
      ["open", "Lid"],
    ]);
    expect(crate?.members[1]).toMatchObject({
      params: [{ content: sentence("What to put in."), name: "value" }],
      remarks: sentence("It lands on top."),
      returns: sentence("The crate, for the next call."),
      signature: "put(value: Value): Crate<Value>",
      summary: sentence("Puts one thing in."),
      throws: [{ content: sentence("when nothing more fits."), name: "FullError" }],
    });
    expect(crate?.members[2]).toMatchObject({
      params: [],
      summary: sentence(
        "Puts several things in, in the order they are given and with the space between them that was asked for.",
      ),
    });
    expect(crate?.members[3]).toMatchObject({ summary: sentence("Lifts the lid.") });
  });

  it("gives a signature a parameter a line when it is too long for one, without a comma after a rest parameter", () => {
    expect(crateNamed("Crate")?.members[2]?.signature).toBe(
      [
        "put(",
        "  values: ReadonlyArray<Value>,",
        "  options: PutOptions<Value>,",
        "  ...labels: ReadonlyArray<string>",
        "): Crate<Value>",
      ].join("\n"),
    );
    expect(crateNamed("pack")?.signature).toBe(
      [
        "declare function pack(value: string): Crate<string>;",
        "declare function pack(",
        "  values: ReadonlyArray<string>,",
        "  options?: PutOptions<string>,",
        "): Crate<string>;",
      ].join("\n"),
    );
  });

  it("does so wherever the signature stands: in a body, as a type, and in what a function returns", () => {
    // The call is 80 characters long, and in the body its line is 82.
    expect(crateNamed("Crane")?.signature).toBe(
      [
        "interface Crane {",
        "  (",
        "    crates: ReadonlyArray<string>,",
        "    to: string,",
        "    onDone?: () => void,",
        "  ): Array<string>;",
        "  readonly onSwing: (",
        "    degrees: number,",
        "    crate: Crate<string>,",
        "    wind?: number,",
        "  ) => boolean | undefined;",
        "}",
      ].join("\n"),
    );
    expect(crateNamed("Lift")?.signature).toBe(
      [
        "type Lift<Value> = (",
        "  crates: ReadonlyArray<Crate<Value>>,",
        "  onDone?: () => void,",
        ") => Promise<void>;",
      ].join("\n"),
    );
    // Of a parameter taken apart, the names have a line each.
    expect(crateNamed("useCrate")?.signature).toBe(
      [
        "declare function useCrate({",
        "  crate,",
        "  places,",
        "  ...options",
        '}: PutOptions<string> & Record<"crate", Crate<string>>): {',
        "  readonly moves: {",
        "    readonly moveTo: (",
        "      place: string,",
        "      crate: Crate<string>,",
        "      onDone?: () => void,",
        "    ) => Promise<string>;",
        "  };",
        "};",
      ].join("\n"),
    );
  });

  it("keeps a component's signature on one line, whose only parameter is its props", () => {
    expect(crateNamed("CrateView")?.signature).toBe(
      "declare function CrateView({ places, ...props }: PutOptions<string> & { readonly crate: Crate<string> }): string;",
    );
  });

  it("shows above the members only what none of them lists, with its comment", () => {
    expect(crateNamed("Crate")?.signature).toBe(
      [
        "interface Crate<Value> extends Lid {",
        "  /** Builds a crate of the same kind. */",
        "  new (size: number): Crate<Value>;",
        "  /** Takes everything out. */",
        "  (): ReadonlyArray<Value>;",
        "  …",
        "}",
      ].join("\n"),
    );
    // More than four properties, a constructor and a static; what a class keeps to itself is on no page.
    expect(crateNamed("FullError")?.signature).toBe(
      [
        "declare class FullError extends Error {",
        "  constructor(",
        "    message: string,",
        "    options: {",
        "      crate: string;",
        "      size: number;",
        "    },",
        "  );",
        "  static is(error: unknown): error is FullError;",
        "  …",
        "}",
      ].join("\n"),
    );
    expect(crateNamed("LostError")?.signature).toBe(
      [
        "declare class LostError extends Error {",
        "  readonly crate: string;",
        "  constructor(crate: string);",
        "}",
      ].join("\n"),
    );
    expect(crateNamed("Lid")?.signature).toBe("interface Lid { … }");
    expect(crateNamed("Empty")?.signature).toBe("interface Empty {\n}");
  });

  it("gives a property declared by its value alone that value as its type", () => {
    expect(crateNamed("FullError")?.members.find(({ name }) => name === "code")).toMatchObject({
      readonly: true,
      signature: 'readonly code = "FULL"',
      type: '"FULL"',
    });
  });

  it("keeps a comment that nothing else shows, above what it is about and filled to the width of the block", () => {
    expect(crateNamed("PutOptions")?.signature).toBe(
      [
        "interface PutOptions<Value> {",
        "  readonly places?: {",
        "    /**",
        "     * The part at the bottom, which carries all the others and so should be the",
        "     * heaviest one of them, if any is.",
        "     */",
        "    readonly bottom?: Value;",
        "    readonly top?: Value;",
        "  };",
        "}",
      ].join("\n"),
    );
    expect(crateNamed("PutOptions")?.members[0]?.signature).not.toContain("/**");
    expect(crateNamed("sizes")?.signature).toContain("  /** Fits under a bed. */\n  flat: number;");
  });

  it("joins the descriptions of an export declared more than once", () => {
    expect(crateNamed("pack")?.comment.summary).toEqual([
      ...sentence("Packs one thing."),
      ...sentence("Packs several things."),
    ]);
  });
});

describe("extractPackage on types that wrap a library or an element", () => {
  const { symbols } = wrapped;
  const typeNamed = (name: string) => symbols.find((symbol) => symbol.name === name);
  const typesOf = (name: string) =>
    Object.fromEntries(typeNamed(name)?.members.map((member) => [member.name, member.type]) ?? []);

  it("lists what the library declares, with its comment and default, and marks the library", () => {
    expect(typesOf("DisclosureProps")).toEqual({
      collapsible: "boolean",
      dir: '"ltr" | "rtl"',
      disabled: "boolean",
      onOpenChange: "(open: boolean) => void",
      onSelect: "(event: Event) => void",
      separator: "string",
      type: '"multiple" | "single"',
      value: "string | string[]",
    });
    expect(typeNamed("DisclosureProps")?.members.find((member) => member.name === "disabled")).toMatchObject({
      defaultValue: "false",
      kind: "property",
      library: "@fixture/library",
      optional: true,
      signature: "disabled?: boolean",
      summary: [{ content: [{ kind: "text", text: "Whether it takes no input." }], kind: "paragraph" }],
    });
  });

  it("names the library that declares an export the package passes on, never the file it is installed in", () => {
    expect(typeNamed("Grid")).toMatchObject({ declaredIn: "@fixture/library", kinds: ["function"] });
    expect(typeNamed("GridProps")).toMatchObject({ declaredIn: "dist/index.d.ts" });
  });

  it("writes a string default in double quotes, however its comment does", () => {
    const defaultOf = (type: string, name: string) =>
      typeNamed(type)?.members.find((member) => member.name === name)?.defaultValue;

    expect(defaultOf("DisclosureProps", "dir")).toBe('"ltr"');
    expect(defaultOf("DisclosureProps", "separator")).toBe('" : "');
    expect(defaultOf("PanelProps", "closeLabel")).toBe('"Close"');
  });

  it("lists no HTML attribute or DOM event handler, whoever declares it", () => {
    const names = symbols
      .filter((symbol) => symbol.name.endsWith("Props"))
      .flatMap((symbol) => symbol.members.map((member) => member.name));

    // React's types declare these for every element, and the fixture library declares some of them again.
    for (const attribute of ["children", "className", "onClick", "onKeyDown", "ref", "role", "style", "tabIndex"]) {
      expect(names).not.toContain(attribute);
    }

    expect(Object.keys(typesOf("PanelProps"))).toEqual(["closeLabel", "side", "size"]);
  });

  it("keeps an attribute the package's own type declares, but not its className", () => {
    expect(typesOf("BadgeProps")).toEqual({ "aria-label": "string | undefined", closeLabel: "string", id: "string" });
    expect(typesOf("ClassError")).toEqual({ className: "string | undefined" });
  });

  it("shows the values of a variant in the order they are written, and of a type read from another property", () => {
    expect(typesOf("PanelProps")).toMatchObject({ side: '"left" | "right"', size: '"sm" | "md" | "lg"' });
    expect(typesOf("PanelTitleProps")).toEqual({ size: '"sm" | "md" | "lg"' });
  });

  it("reads @defaultValue", () => {
    expect(typeNamed("PanelProps")?.members.find((member) => member.name === "closeLabel")?.defaultValue).toBe(
      '"Close"',
    );
  });

  it("says what selects a member that only some sides of a union take", () => {
    const conditions = (name: string) =>
      typeNamed(name)?.members.map((member) => [member.name, member.optional, member.condition]);

    expect(conditions("DisclosureProps")).toContainEqual([
      "collapsible",
      true,
      { member: "type", values: ['"single"'] },
    ]);
    // `path?: never` and `mode?: never` say that a side does not take them.
    expect(conditions("Storage")).toEqual([
      ["kind", false, undefined],
      ["maxAgeDays", false, { member: "kind", values: ['"cookie"'] }],
      ["path", false, { member: "kind", values: ['"file"'] }],
    ]);
  });

  it("tells the sides of a union apart by a property that one takes and another refuses", () => {
    const members = (name: string) =>
      typeNamed(name)?.members.map((member) => [member.name, member.optional, member.type, member.condition]);

    expect(members("SlotsProps")).toEqual([
      ["length", false, "number", undefined],
      ["onComplete", true, "(value: string) => void", undefined],
      ["render", false, "(length: number) => ReactNode", { member: "children", values: ["undefined"] }],
    ]);
  });

  it("names a library with too many members to list, and lists the package's own", () => {
    expect(typeNamed("GridProps")).toMatchObject({
      libraries: [{ homepage: "https://library.example.com", memberCount: 31, name: "@fixture/library" }],
      members: [{ name: "gap" }],
      signature: "interface GridProps extends ComponentProps<typeof Grid> {\n  gap?: number;\n}",
    });
    expect(typeNamed("DisclosureProps")?.libraries).toBeUndefined();
  });

  it("lists nothing for a type a table would mislead about", () => {
    for (const name of ["Brand", "Compound", "Dependency", "Source"]) {
      expect(typeNamed(name)?.members).toEqual([]);
    }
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

  describe("with a line for the props a library says nothing about", () => {
    const describing = (libraryProps: Readonly<Record<string, string>>) =>
      buildReference(
        {
          categories: [
            { pages: [{ description: "All.", modules: ["index"], slug: "all", title: "All" }], title: "Core" },
          ],
          libraryProps,
        },
        // The outline places an export by module, and `Grid` is one the library declares.
        { ...wrapped, symbols: wrapped.symbols.filter(({ module }) => module === "index") },
      );

    it("shows the line where the library has none, and leaves the words of others alone", async () => {
      const { pages } = await describing({
        onOpenChange: "Called with the new `open` state.",
        type: 'How many open. @defaultValue `"single"`',
      });
      const members = pages[0]?.symbols.find(({ name }) => name === "DisclosureProps")?.members;
      const memberNamed = (name: string) => members?.find((member) => member.name === name);

      expect(memberNamed("onOpenChange")).toMatchObject({
        defaultValue: undefined,
        summary: [
          {
            content: [
              { kind: "text", text: "Called with the new " },
              { kind: "code", text: "open" },
              { kind: "text", text: " state." },
            ],
            kind: "paragraph",
          },
        ],
      });
      expect(memberNamed("type")).toMatchObject({
        defaultValue: '"single"',
        summary: [{ content: [{ kind: "text", text: "How many open." }], kind: "paragraph" }],
      });
      expect(memberNamed("onSelect")?.summary).toEqual([
        { content: [{ kind: "text", text: "Called with the native event, not React's." }], kind: "paragraph" },
      ]);
      expect(memberNamed("separator")?.summary).toEqual([]);
    });

    it.each([
      ["a prop its library describes", "onSelect"],
      ["a prop of the package's own", "side"],
      ["a prop nothing has", "nope"],
    ])("fails on a line for %s", async (_name, prop) => {
      await expect(describing({ [prop]: "A line." })).rejects.toThrow(
        `"libraryProps" has a line for "${prop}", and no library leaves a prop of that name without one`,
      );
    });
  });
});
