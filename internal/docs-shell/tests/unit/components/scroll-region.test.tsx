import { cleanup, render, screen } from "@testing-library/react";

import { ScrollRegion } from "#components/scroll-region";
import { stubContentWidth } from "#tests/unit/support/layout";

afterEach(() => {
  cleanup();
});

describe("ScrollRegion", () => {
  it("renders the element it is given, with a role that takes its name", () => {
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
    // jsdom lays nothing out: this is the class that keeps the focus ring inside the region's edge.
    expect(code.className).toBe("relative focus-visible:-outline-offset-2 overflow-x-auto");
  });

  it.each([
    ["a Tab stop while its content is wider than it is", 900, "0"],
    ["no Tab stop while its content fits, where the arrow keys would do nothing", 100, null],
  ])("is %s", (_what, contentWidth, tabIndex) => {
    stubContentWidth(contentWidth);
    // Shiki puts a stop on every `<pre>` it highlights, which a page hands on.
    render(<ScrollRegion {...{ tabIndex: 0 }} aria-label="Code, scrollable" as="pre" />);

    expect(screen.getByRole("group").getAttribute("tabindex")).toBe(tabIndex);
  });
});
