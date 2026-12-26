import type { ApiBlock, ApiMember, ApiSymbol } from "@internal/docs-api/model";
import { cleanup, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";

import { ApiSymbolSection } from "#components/api/api-symbol";
import { createMemoryConsentStorage, createTestRuntime, TestSite } from "#tests/unit/support/site";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { readonly children: ReactNode; readonly to: string }) => <a href={to}>{children}</a>,
}));

vi.mock("virtual:docs-api/index", () => ({
  apiIndex: {
    categories: [
      {
        pages: [{ description: "", exports: ["Container", "Resolver"], slug: "container", title: "Container" }],
        title: "Core",
      },
    ],
    packageName: "@codefast/di",
    version: "1.0.0",
  },
  apiPages: {},
}));

afterEach(() => {
  cleanup();
});

function text(value: string): ReadonlyArray<ApiBlock> {
  return [{ content: [{ kind: "text", text: value }], kind: "paragraph" }];
}

function member(overrides: Partial<ApiMember> & Pick<ApiMember, "name">): ApiMember {
  return {
    kind: "property",
    optional: false,
    readonly: false,
    signature: "",
    summary: [],
    type: "string",
    ...overrides,
  };
}

const BASE: ApiSymbol = {
  comment: { examples: [], params: [], see: [], summary: text("The public surface."), throws: [] },
  declaredIn: "dist/container/container.d.ts",
  importPath: "@codefast/di",
  kinds: ["interface", "const"],
  members: [],
  name: "Container",
  signature: "interface Container {}",
};

function renderSymbol(symbol: ApiSymbol): HTMLElement {
  render(
    <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
      <ApiSymbolSection anchor="container" symbol={symbol} />
    </TestSite>,
  );

  return screen.getByRole("region", { name: symbol.name });
}

describe("ApiSymbolSection", () => {
  it("heads the section with the name as its anchor, the kinds and the version it arrived in", () => {
    const section = renderSymbol({ ...BASE, comment: { ...BASE.comment, since: "0.3.0" } });

    expect(within(section).getByRole("heading", { level: 2 }).id).toBe("container");
    expect(within(section).getByText("interface + const")).toBeDefined();
    expect(within(section).getByText("Since 0.3.0")).toBeDefined();
    expect(within(section).getByText("The public surface.")).toBeDefined();
    expect(within(section).getByText("dist/container/container.d.ts")).toBeDefined();
  });

  it("lists an interface with methods as members and what each returns, inherited ones marked", () => {
    const section = renderSymbol({
      ...BASE,
      members: [
        member({ kind: "method", name: "resolve", parameters: "token, options?", type: "T" }),
        member({ inheritedFrom: "Resolver", name: "isDisposed", readonly: true, type: "boolean" }),
      ],
    });
    const table = within(section).getByRole("table", { name: "Members of the Container interface" });
    const [resolve, isDisposed] = within(table).getAllByRole("row").slice(1);

    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Member of interface Container", "Returns"]);
    expect(resolve && within(resolve).getByText("resolve(token, options?)")).toBeDefined();
    expect(resolve && within(resolve).getByText("T")).toBeDefined();
    expect(isDisposed && within(isDisposed).getByText("from Resolver")).toBeDefined();
    expect(isDisposed && within(isDisposed).getByText("readonly boolean")).toBeDefined();
  });

  it("lists a properties-only shape with types, flags and descriptions", () => {
    const section = renderSymbol({
      ...BASE,
      kinds: ["interface"],
      members: [
        member({
          name: "strict",
          optional: true,
          readonly: true,
          summary: text("Fail on a missing binding."),
          type: "",
        }),
      ],
      name: "ContainerOptions",
    });
    const table = within(section).getByRole("table", { name: "Properties of interface ContainerOptions" });

    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Property", "Type", "Description"]);
    expect(within(table).getByText("optional, readonly")).toBeDefined();
    // A declaration without a written type shows a dash, not an empty cell.
    expect(within(table).getByText("—")).toBeDefined();
    expect(within(table).getByText("Fail on a missing binding.")).toBeDefined();
  });

  it("shows the defaults once a property has one, and marks a required property beside optional ones", () => {
    const section = renderSymbol({
      ...BASE,
      kinds: ["type"],
      members: [
        member({ name: "type" }),
        member({ defaultValue: '"vertical"', name: "orientation", optional: true }),
        member({ name: "value", optional: true }),
      ],
      name: "AccordionProps",
    });
    const table = within(section).getByRole("table", { name: "Properties of type AccordionProps" });
    const [type, orientation, value] = within(table).getAllByRole("row").slice(1);

    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Property", "Type", "Default", "Description"]);
    expect(type && within(type).getByText("required")).toBeDefined();
    expect(orientation && within(orientation).getByText('"vertical"')).toBeDefined();
    expect(orientation && within(orientation).queryByText("required")).toBeNull();
    expect(value && within(value).getByText("None")).toBeDefined();
  });

  it("marks no property of a shape that requires them all", () => {
    const section = renderSymbol({ ...BASE, kinds: ["interface"], members: [member({ name: "id" })], name: "Event" });

    expect(within(section).getByText("id")).toBeDefined();
    expect(within(section).queryByText("required")).toBeNull();
  });

  it("says what a member needs when only some sides of a union take it", () => {
    const section = renderSymbol({
      ...BASE,
      kinds: ["type"],
      members: [
        member({
          condition: { member: "type", values: ['"single"'] },
          name: "collapsible",
          optional: true,
          type: "boolean",
        }),
      ],
      name: "AccordionProps",
    });
    const table = within(section).getByRole("table", { name: "Properties of type AccordionProps" });

    expect(within(table).getByText('when type is "single"')).toBeDefined();
  });

  it("says once which libraries declare members, and from which row on when the package has its own", () => {
    const fromLibraries = [
      member({ library: "@radix-ui/react-accordion", name: "type" }),
      member({ library: "@radix-ui/react-accordion", name: "value" }),
      member({ library: "@radix-ui/react-primitive", name: "asChild" }),
    ];
    const wrapped = renderSymbol({ ...BASE, kinds: ["type"], members: fromLibraries });

    expect(wrapped.textContent).toContain("Declared by @radix-ui/react-accordion and @radix-ui/react-primitive.");
    cleanup();

    const extended = renderSymbol({ ...BASE, members: [member({ name: "tone" }), ...fromLibraries.slice(0, 2)] });

    expect(extended.textContent).toContain("type and the rows after it are declared by @radix-ui/react-accordion.");
    cleanup();

    const last = renderSymbol({ ...BASE, members: [member({ name: "tone" }), ...fromLibraries.slice(2)] });

    expect(last.textContent).toContain("asChild is declared by @radix-ui/react-primitive.");
    cleanup();

    expect(renderSymbol({ ...BASE, members: [member({ name: "tone" })] }).textContent).not.toContain("declared by");
  });

  it("names a library whose members it does not list, and links its documentation", () => {
    const section = renderSymbol({
      ...BASE,
      kinds: ["type"],
      libraries: [
        { homepage: "https://daypicker.dev", memberCount: 63, name: "react-day-picker" },
        { memberCount: 40, name: "undocumented" },
      ],
      name: "CalendarProps",
    });

    expect(within(section).queryByRole("table")).toBeNull();
    expect(section.textContent).toContain("Takes 63 properties that react-day-picker declares; see its documentation");
    expect(section.textContent).toContain("Takes 40 properties that undocumented declares.");
    expect(
      within(section)
        .getByRole("link", { name: /its documentation/ })
        .getAttribute("href"),
    ).toBe("https://daypicker.dev");
  });

  it("explains a name that is both an interface and a constant, with the constant's type", () => {
    const section = renderSymbol({
      ...BASE,
      kinds: ["interface", "const"],
      signature: "interface Container {}\ndeclare const Container: ContainerStatic;",
    });

    expect(section.textContent).toContain(
      "The name is both an interface and a value: interface Container is the instance surface, and the Container constant is the factory, typed ContainerStatic.",
    );
  });

  it("shows a property's remarks under the table, apart from its description", () => {
    const section = renderSymbol({
      ...BASE,
      kinds: ["interface"],
      members: [
        member({
          name: "strict",
          remarks: text("Children inherit it."),
          summary: text("Fail on a missing binding."),
          type: "boolean",
        }),
      ],
      name: "ContainerOptions",
    });
    const table = within(section).getByRole("table", { name: "Properties of interface ContainerOptions" });

    expect(within(table).queryByText("Children inherit it.")).toBeNull();
    expect(within(section).getByText("Remarks")).toBeDefined();
    expect(within(section).getByText("Children inherit it.")).toBeDefined();
  });

  it("shows the highlighted signature when the build supplies one, the plain text otherwise", () => {
    const highlighted = renderSymbol({
      ...BASE,
      signatureHtml: '<span class="line"><span>interface</span></span>',
    });
    const name = "Container signature, scrollable code";

    expect(within(highlighted).getByRole("group", { name }).querySelector(".shiki span")?.textContent).toBe(
      "interface",
    );
    expect(within(highlighted).getByRole("button", { name: "Copy signature" })).toBeDefined();
    cleanup();

    const plain = renderSymbol(BASE);

    expect(within(plain).getByRole("group", { name }).textContent).toBe("interface Container {}");
  });

  it("renders the rest of the TSDoc, resolving links to exports, URLs, and unknown names", () => {
    const section = renderSymbol({
      ...BASE,
      comment: {
        ...BASE.comment,
        deprecated: text("Use another one."),
        examples: [[{ code: "container.resolve(token);", kind: "code", language: "ts" }]],
        params: [{ content: text("What to resolve."), name: "token" }],
        remarks: text("Resolution is synchronous."),
        returns: text("The value."),
        see: [
          [
            {
              content: [
                { kind: "link", target: "Resolver", text: "Resolver" },
                { kind: "text", text: " and " },
                { kind: "link", target: "https://example.com/spec", text: "the spec" },
                { kind: "text", text: " and " },
                { kind: "link", target: "Elsewhere", text: "Elsewhere" },
              ],
              kind: "paragraph",
            },
          ],
        ],
        throws: [text("DiError when unbound."), text("TypeError when disposed.")],
      },
    });

    for (const label of ["Deprecated", "Returns", "Remarks", "Example", "See also"]) {
      expect(within(section).getByText(label)).toBeDefined();
    }
    expect(within(section).getAllByText("Throws")).toHaveLength(2);
    expect(within(section).getByRole("table", { name: "Parameters of Container" }).textContent).toContain(
      "What to resolve.",
    );
    expect(within(section).getByText("container.resolve(token);")).toBeDefined();
    expect(within(section).getByRole("link", { name: "Resolver" }).getAttribute("href")).toBe(
      "/api/container#resolver",
    );
    expect(
      within(section)
        .getByRole("link", { name: /the spec/ })
        .getAttribute("href"),
    ).toBe("https://example.com/spec");
    expect(within(section).queryByRole("link", { name: "Elsewhere" })).toBeNull();
    expect(within(section).getByText("Elsewhere").tagName).toBe("CODE");
  });
});
