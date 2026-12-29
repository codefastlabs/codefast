import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

import { PackageGrid } from "#tags/package-grid";

const revealed: Array<string | null> = [];

beforeEach(() => {
  revealed.length = 0;
  Element.prototype.scrollIntoView = function scrollIntoView(this: Element): void {
    revealed.push(this.textContent);
  };
});

afterEach(() => {
  cleanup();
});

describe("PackageGrid", () => {
  it("scrolls the filter to a group once it is picked, never on the press that comes before", () => {
    const Filter = PackageGrid.headerEnd as () => ReactNode;

    render(<Filter />);

    const tooling = screen.getByRole("radio", { name: "Tooling" });

    fireEvent.pointerDown(tooling);
    fireEvent.mouseDown(tooling);
    act(() => {
      tooling.focus();
    });
    expect(revealed).toEqual([]);

    fireEvent.click(tooling);
    expect(tooling.getAttribute("aria-checked")).toBe("true");
    expect(revealed).toEqual(["Tooling"]);
  });
});
