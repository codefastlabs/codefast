import { cleanup, render, screen } from "@testing-library/react";

import { ScrollRegion } from "#components/scroll-region";

afterEach(() => {
  cleanup();
});

describe("ScrollRegion", () => {
  it("renders the element it is given, reachable by keyboard, with a role that takes its name", () => {
    render(
      <>
        <ScrollRegion aria-label="Code, scrollable" as="pre" className="overflow-x-auto">
          const a = 1;
        </ScrollRegion>
        <ScrollRegion aria-label="Table, scrolls sideways" as="section" />
      </>,
    );

    const code = screen.getByRole("group", { name: "Code, scrollable" });
    const table = screen.getByRole("region", { name: "Table, scrolls sideways" });

    expect([code.tagName, table.tagName]).toEqual(["PRE", "SECTION"]);
    expect([code.tabIndex, table.tabIndex]).toEqual([0, 0]);
    // jsdom lays nothing out: this is the class that keeps the focus ring inside the region's edge.
    expect(code.className).toBe("relative focus-visible:-outline-offset-2 overflow-x-auto");
  });
});
