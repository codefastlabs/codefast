import { cleanup, render, screen } from "@testing-library/react";

import { ScrollRegion } from "#components/scroll-region";

afterEach(() => {
  cleanup();
});

describe("ScrollRegion", () => {
  it("renders the element it is given, reachable by keyboard", () => {
    render(
      <ScrollRegion aria-label="Code, scrollable" as="pre" className="overflow-x-auto">
        const a = 1;
      </ScrollRegion>,
    );

    const region = screen.getByLabelText("Code, scrollable");

    expect(region.tagName).toBe("PRE");
    expect(region.tabIndex).toBe(0);
    expect(region.className).toBe("relative overflow-x-auto");
  });
});
