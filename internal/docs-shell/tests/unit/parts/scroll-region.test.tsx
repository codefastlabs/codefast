import { cleanup, render, screen } from "@testing-library/react";

import { ScrollRegion } from "#parts/scroll-region";
import { stubContentWidth } from "#tests/unit/support/layout";

afterEach(() => {
  cleanup();
});

describe("ScrollRegion", () => {
  it.each([
    ["pre", "group"],
    ["section", "region"],
  ] as const)("is a Tab stop while it scrolls, a %s with a role that takes its name", (as, role) => {
    stubContentWidth(900);
    render(<ScrollRegion aria-label="Code, scrollable" as={as} className="overflow-x-auto" />);

    const box = screen.getByRole(role, { name: "Code, scrollable" });

    expect([box.tagName, box.getAttribute("tabindex")]).toEqual([as.toUpperCase(), "0"]);
    // jsdom lays nothing out: this is the class that keeps the focus ring inside the region's edge.
    expect(box.className).toBe("relative focus-visible:-outline-offset-2 overflow-x-auto");
  });

  it("is no Tab stop while its content fits, and says nothing of scrolling", () => {
    stubContentWidth(100);
    // Shiki puts a stop on every `<pre>` it highlights, which a page hands on.
    const { container } = render(<ScrollRegion {...{ tabIndex: 0 }} aria-label="Code, scrollable" as="pre" />);

    expect(container.querySelector("pre")?.getAttributeNames()).toEqual(["class"]);
  });
});
