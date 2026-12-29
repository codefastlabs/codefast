import { cleanup, render, screen } from "@testing-library/react";

import { ThemeToken, ThemeTokens } from "#tags/brand";

afterEach(() => {
  cleanup();
});

describe("ThemeTokens", () => {
  it("reads the value of a token that the theme leaves out as none", () => {
    render(
      <ThemeTokens>
        <ThemeToken {...{ name: "nowhere", role: "Nothing" }} />
      </ThemeTokens>,
    );

    expect(screen.getAllByText("None")).toHaveLength(2);
  });
});
