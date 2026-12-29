import type { ApiSymbol } from "@internal/docs-api/model";
import { cleanup, screen, within } from "@testing-library/react";

import { ApiSymbolSection } from "#parts/api/api-symbol";
import { apiComment, apiMember, apiSymbol, paragraph } from "#tests/unit/support/api";
import { stubContentWidth } from "#tests/unit/support/layout";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("virtual:docs-api/index", async () => {
  const { apiIndexOf } = await import("#tests/unit/support/api");

  return { apiIndex: apiIndexOf("container", ["Container", "ContainerStatic", "Resolver"]), apiPages: {} };
});

afterEach(() => {
  cleanup();
});

const BASE = apiSymbol("Container", {
  comment: apiComment({ summary: [paragraph("The public surface.")] }),
  declaredIn: "dist/container/container.d.ts",
  kinds: ["interface", "const"],
});

function renderSymbol(symbol: ApiSymbol): HTMLElement {
  renderInSite(<ApiSymbolSection anchor="container" symbol={symbol} />);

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

  it("lists the members of a type with methods by their signatures, and those of a type without any in a table", () => {
    const listed = renderSymbol({
      ...BASE,
      members: [apiMember("isDisposed"), apiMember("resolve", { kind: "method", signature: "resolve(): string" })],
    });

    expect(within(listed).getByRole("heading", { level: 3, name: "Members" })).toBeDefined();
    expect(within(listed).queryByRole("table")).toBeNull();
    cleanup();

    const tabled = renderSymbol({ ...BASE, members: [apiMember("isDisposed")] });

    expect(within(tabled).getByRole("table", { name: "Properties of interface Container" })).toBeDefined();
    cleanup();

    expect(within(renderSymbol(BASE)).queryByRole("table")).toBeNull();
  });

  it("says once which libraries declare members, and from which row on when the package has its own", () => {
    const fromLibraries = [
      apiMember("type", { library: "@radix-ui/react-accordion" }),
      apiMember("value", { library: "@radix-ui/react-accordion" }),
      apiMember("asChild", { library: "@radix-ui/react-primitive" }),
    ];
    const wrapped = renderSymbol({ ...BASE, kinds: ["type"], members: fromLibraries });

    expect(wrapped.textContent).toContain("Declared by @radix-ui/react-accordion and @radix-ui/react-primitive.");
    cleanup();

    const extended = renderSymbol({ ...BASE, members: [apiMember("tone"), ...fromLibraries.slice(0, 2)] });

    expect(extended.textContent).toContain("type and the rows after it are declared by @radix-ui/react-accordion.");
    cleanup();

    const tone = apiMember("tone", { remarks: [paragraph("Only a card has one.")] });
    const last = renderSymbol({ ...BASE, members: [tone, ...fromLibraries.slice(2)] });

    // Right under the table, before what the table has no column for.
    expect(last.textContent).toMatch(/asChild is declared by @radix-ui\/react-primitive\..*Only a card has one\./);
    cleanup();

    expect(renderSymbol({ ...BASE, members: [apiMember("tone")] }).textContent).not.toContain("declared by");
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
    expect(within(section).getByRole("link", { name: "ContainerStatic" }).getAttribute("href")).toBe(
      "/api/container#container-static",
    );
  });

  it("shows the highlighted signature when the build supplies one, the plain text otherwise", () => {
    stubContentWidth(900);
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

  it("puts what its comment says around the block: the type parameters at once under it, the rest after the members", () => {
    const section = renderSymbol({
      ...BASE,
      comment: apiComment({
        deprecated: [paragraph("Use another one.")],
        remarks: [paragraph("Resolution is synchronous.")],
        summary: [paragraph("The public surface.")],
        typeParams: [{ content: [paragraph("What it holds.")], name: "Value" }],
      }),
      members: [apiMember("isDisposed", { summary: [paragraph("Whether it is.")] })],
    });
    const order = [
      "Use another one.",
      "The public surface.",
      "Copy signature",
      "What it holds.",
      "Whether it is.",
      "Resolution is synchronous.",
      "Declared in",
    ];
    const html = section.innerHTML;

    expect(order.map((text) => html.indexOf(text))).toEqual(
      order.map((text) => html.indexOf(text)).toSorted((a, b) => a - b),
    );
    expect(order.filter((text) => !html.includes(text))).toEqual([]);
  });

  it("resolves the links of a comment to exports, URLs, and unknown names", () => {
    const section = renderSymbol({
      ...BASE,
      comment: apiComment({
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
      }),
    });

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
