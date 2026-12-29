import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { Bar, BarChart, Brush, Pie, PieChart, XAxis } from "recharts";

import { ChartContainer, ChartTooltip, ChartTooltipContent } from "#components/chart";
import { ScrollArea } from "#components/scroll-area";
import { addStylesheet } from "#tests/unit/support/stylesheet";

const MONTHS = [
  { desktop: 186, month: "January" },
  { desktop: 305, month: "February" },
];

function drawChart(chart: ReactElement): void {
  render(<ChartContainer config={{ desktop: { label: "Desktop" } }}>{chart}</ChartContainer>);
}

/** Reads the outline an element shows, or nothing if it shows none. */
function ringOf(element: Element | null): string | undefined {
  if (element === null) {
    throw new Error("The chart does not draw this part.");
  }

  const { outlineColor, outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(element);

  return outlineStyle === "none" ? undefined : [outlineWidth, outlineStyle, outlineColor, outlineOffset].join(" ");
}

describe("a chart with the keyboard's focus", () => {
  let ring: string | undefined;

  beforeAll(async () => {
    await addStylesheet();

    // A chart fills its box, so its ring is the one of a part that fills its box: inside, where a card cannot clip it.
    const { container, unmount } = render(<ScrollArea aria-label="Releases" tabIndex={0} />);
    const viewport = container.querySelector<HTMLElement>("[data-slot=scroll-area-viewport]");

    viewport?.focus();
    ring = ringOf(viewport);
    unmount();
  });

  test.each([
    ["a tooltip", <ChartTooltip key="tooltip" content={<ChartTooltipContent />} />],
    ["no tooltip", null],
  ])("has the ring of a part that fills its box, with %s", async (_, tooltip) => {
    drawChart(
      <BarChart data={MONTHS}>
        <XAxis dataKey="month" />
        {tooltip}
        <Bar dataKey="desktop" isAnimationActive={false} />
      </BarChart>,
    );

    const chart = screen.getByRole("application");

    expect(ringOf(chart)).toBeUndefined();

    await userEvent.tab();

    expect(chart).toHaveFocus();
    expect(ringOf(chart)).toBe(ring);
  });

  test("has the ring when the focus is on a part of it, which has none of its own", () => {
    drawChart(
      <PieChart>
        <Pie data={MONTHS} dataKey="desktop" isAnimationActive={false} nameKey="month" />
      </PieChart>,
    );

    const slice = document.querySelector<SVGElement>(".recharts-sector");

    act(() => {
      slice?.focus();
    });

    expect(slice).toHaveFocus();
    expect(ringOf(slice)).toBeUndefined();
    expect(ringOf(screen.getByRole("application"))).toBe(ring);
  });

  test("shows which handle of its brush has the focus", async () => {
    drawChart(
      <BarChart data={MONTHS}>
        <Bar dataKey="desktop" isAnimationActive={false} />
        <Brush dataKey="month" />
      </BarChart>,
    );

    const [first, second] = screen.getAllByRole("slider");

    await userEvent.tab();
    await userEvent.tab();

    expect(first).toHaveFocus();
    expect(ringOf(first ?? null)).toBeDefined();
    expect(ringOf(second ?? null)).toBeUndefined();
  });
});
