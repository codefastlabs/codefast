import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, ReactNode } from "react";
import { Bar, BarChart, XAxis } from "recharts";

import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "#components/chart";

const CONFIG = { desktop: { label: "Desktop" }, mobile: { label: "Mobile" } };

const MONTHS = [
  { desktop: 186, mobile: 80, month: "January" },
  { desktop: 305, mobile: 200, month: "February" },
  { desktop: 237, mobile: 120, month: "March" },
];

interface VisitorsProps extends Omit<ComponentProps<typeof ChartContainer>, "children" | "config"> {
  children?: ReactNode;
  config?: ComponentProps<typeof ChartContainer>["config"];
  data?: typeof MONTHS;
}

function Visitors({
  children = <ChartTooltip content={<ChartTooltipContent />} />,
  config = CONFIG,
  data = MONTHS,
  ...props
}: VisitorsProps) {
  return (
    <ChartContainer config={config} {...props}>
      <BarChart data={data}>
        <XAxis dataKey="month" />
        {children}
        <Bar dataKey="desktop" isAnimationActive={false} />
        <Bar dataKey="mobile" isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );
}

describe("chart", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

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
  });

  test("a series that config leaves out has its own name in the legend, as in the tooltip", async () => {
    render(
      <Visitors config={{ desktop: { label: "Desktop" } }}>
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
      </Visitors>,
    );

    expect(screen.getByText("Desktop")).toBeInTheDocument();
    expect(screen.getByText("mobile")).toBeInTheDocument();

    await userEvent.tab();

    expect(screen.getAllByText("mobile")).toHaveLength(2);
  });

  test("a tooltip whose rows share a nameKey has a row for each series, which the next point updates", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <Visitors>
        <ChartTooltip content={<ChartTooltipContent nameKey="month" />} />
      </Visitors>,
    );
    await userEvent.tab();

    const [desktop, mobile] = [screen.getByText("186"), screen.getByText("80")];

    await userEvent.keyboard("{ArrowRight}");

    expect(desktop).toHaveTextContent("305");
    expect(mobile).toHaveTextContent("200");
    expect(error).not.toHaveBeenCalled();
  });
});
