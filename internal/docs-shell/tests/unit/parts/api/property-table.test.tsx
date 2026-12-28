import type { ApiMember } from "@internal/docs-api/model";
import { cleanup, render, screen, within } from "@testing-library/react";

import { PropertyTable } from "#parts/api/property-table";
import { apiMember, paragraph } from "#tests/unit/support/api";

afterEach(() => {
  cleanup();
});

/** Draws the table of `BoxProps`, and gives its rows under the header. */
function rowsOf(members: ReadonlyArray<ApiMember>): ReadonlyArray<HTMLElement> {
  render(<PropertyTable members={members} name="BoxProps" owner="interface BoxProps" />);

  return within(screen.getByRole("table", { name: "Properties of interface BoxProps" }))
    .getAllByRole("row")
    .slice(1);
}

function headings(): ReadonlyArray<string> {
  return screen.getAllByRole("columnheader").map(({ textContent }) => textContent);
}

describe("PropertyTable", () => {
  it("lists each property with its type, its flags and its description", () => {
    const [strict] = rowsOf([
      apiMember("strict", {
        optional: true,
        readonly: true,
        summary: [paragraph("Fail on a missing binding.")],
        type: "boolean",
      }),
    ]);

    expect(headings()).toEqual(["Property", "Type", "Description"]);
    expect(strict && within(strict).getByText("optional, readonly")).toBeDefined();
    expect(strict && within(strict).getByText("boolean")).toBeDefined();
    expect(strict && within(strict).getByText("Fail on a missing binding.")).toBeDefined();
  });

  it("shows the defaults once a property has one, and marks a required property beside optional ones", () => {
    const [type, orientation, value] = rowsOf([
      apiMember("type"),
      apiMember("orientation", { defaultValue: '"vertical"', optional: true }),
      apiMember("value", { optional: true }),
    ]);

    expect(headings()).toEqual(["Property", "Type", "Default", "Description"]);
    expect(type && within(type).getByText("required")).toBeDefined();
    expect(orientation && within(orientation).getByText('"vertical"')).toBeDefined();
    expect(orientation && within(orientation).queryByText("required")).toBeNull();
    // Neither a default nor a description.
    expect(value && within(value).getAllByText("None")).toHaveLength(2);
  });

  it("marks no property of a shape that requires them all", () => {
    rowsOf([apiMember("id")]);

    expect(screen.queryByText("required")).toBeNull();
  });

  it("has a description that is missing read out as none, where the eye sees a dash", () => {
    const [id] = rowsOf([apiMember("id")]);
    const cell = id?.lastElementChild;

    expect(cell?.textContent).toBe("—None");
    expect(cell?.querySelector("[aria-hidden]")?.textContent).toBe("—");
  });

  it("says what a property needs when only some sides of a union take it, and which type declares it", () => {
    const [collapsible] = rowsOf([
      apiMember("collapsible", {
        condition: { member: "type", values: ['"single"'] },
        inheritedFrom: "Named",
        optional: true,
      }),
    ]);

    expect(collapsible?.firstElementChild?.textContent).toBe('collapsible optional when type is "single" from Named');
  });

  it("puts the rest of what a comment says under the table, by the name of the property", () => {
    rowsOf([
      apiMember("id"),
      apiMember("strict", {
        deprecated: [paragraph("Always on.")],
        remarks: [paragraph("Children inherit it.")],
        summary: [paragraph("Fail on a missing binding.")],
      }),
    ]);

    expect(within(screen.getByRole("table")).queryByText("Children inherit it.")).toBeNull();
    expect(screen.getByText("Children inherit it.").previousElementSibling?.textContent).toBe("strict remarks");
    expect(screen.getByText("Always on.").previousElementSibling?.textContent).toBe("strict deprecated");
  });
});
