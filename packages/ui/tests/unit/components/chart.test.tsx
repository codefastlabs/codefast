import { render, screen } from "@testing-library/react";

import { ChartContainer, ChartLegendContent } from "#components/chart";

describe("chart", () => {
  test("a legend keyed by name lists entries whose config has no colour without a key clash", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});

    render(
      <ChartContainer config={{ chrome: { label: "Chrome" }, safari: { label: "Safari" } }}>
        <ChartLegendContent
          nameKey="browser"
          payload={[
            { color: "red", payload: { browser: "chrome" }, value: "chrome" },
            { color: "blue", payload: { browser: "safari" }, value: "safari" },
          ]}
        />
      </ChartContainer>,
    );

    expect(screen.getByText("Chrome")).toBeInTheDocument();
    expect(screen.getByText("Safari")).toBeInTheDocument();
    expect(error).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});
