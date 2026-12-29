import type { ApiMember, ApiPage, ApiSymbol } from "@internal/docs-api/model";
import { cleanup, render, screen, within } from "@testing-library/react";

import { ApiPageContext, Props } from "#tags/props";
import { apiMember, apiSymbol, paragraph } from "#tests/unit/support/api";
import { stubContentWidth } from "#tests/unit/support/layout";

vi.mock("virtual:docs-api/index", () => ({ apiIndex: null, apiPages: {} }));

function member(name: string, parts: Partial<ApiMember> = {}): ApiMember {
  return apiMember(name, { optional: true, summary: [paragraph(`About ${name}.`)], ...parts });
}

function symbol(name: string, members: ReadonlyArray<ApiMember> = []): ApiSymbol {
  return apiSymbol(name, { kinds: ["function"], members });
}

const ACCORDION: ApiPage = {
  category: "Layout",
  description: "Sections.",
  slug: "accordion",
  symbols: [
    symbol("Accordion"),
    symbol("AccordionItem"),
    symbol("AccordionProps", [
      member("type", { optional: false, type: '"multiple" | "single"' }),
      member("collapsible", {
        condition: { member: "type", values: ['"single"'] },
        defaultValue: "false",
        type: "boolean",
      }),
    ]),
    symbol("AccordionItemProps", [member("value", { optional: false })]),
  ],
  title: "Accordion",
};

function renderPick(pick: string): HTMLElement {
  render(
    <ApiPageContext value={ACCORDION}>
      <Props pick={pick} />
    </ApiPageContext>,
  );

  return screen.getByRole("table", { name: "The props of Accordion most pages set, by part" });
}

function headings(table: HTMLElement): Array<string | null> {
  return within(table)
    .getAllByRole("columnheader")
    .map((cell) => cell.textContent);
}

afterEach(() => {
  cleanup();
});

describe("Props", () => {
  it("draws the picked props part by part, from the page's reference", () => {
    stubContentWidth(900);
    const table = renderPick("Accordion: type, collapsible; AccordionItem: value");
    const [accordion, item] = within(table).getAllByRole("rowgroup").slice(1);

    expect(screen.getByRole("region", { name: "Accordion props, scrolls sideways" })).toBeDefined();
    expect(headings(table)).toEqual(["Prop", "Type", "Default", "Description"]);
    expect(
      within(table)
        .getAllByRole("rowheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Accordion", "AccordionItem"]);
    expect(accordion && within(accordion).getByText('"multiple" | "single"')).toBeDefined();
    expect(accordion && within(accordion).getByText("About collapsible.")).toBeDefined();
    expect(item && within(item).getByText("value")).toBeDefined();
  });

  it("marks a required prop, names what one needs, and says when it has no default", () => {
    const [, type, collapsible] = within(renderPick("Accordion: type, collapsible")).getAllByRole("row").slice(1);

    expect(type && within(type).getByText("required")).toBeDefined();
    expect(type && within(type).getByText("None")).toBeDefined();
    expect(collapsible && within(collapsible).queryByText("required")).toBeNull();
    expect(collapsible && within(collapsible).getByText('when type is "single"')).toBeDefined();
    expect(collapsible && within(collapsible).getByText("false")).toBeDefined();
  });

  it("leaves the default column out when no picked prop has one", () => {
    expect(headings(renderPick("AccordionItem: value"))).toEqual(["Prop", "Type", "Description"]);
  });

  it("fails on a prop the reference lacks, and on a page that is no component's", () => {
    const silent = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderPick("Accordion: className")).toThrow('lists no prop "className"');
    expect(() => render(<Props pick="Accordion: type" />)).toThrow("<Props> sits only on a component's page");
    silent.mockRestore();
  });
});
