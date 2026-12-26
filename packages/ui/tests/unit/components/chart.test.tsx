import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, ReactNode } from "react";
import { Bar, BarChart, Pie, PieChart, XAxis } from "recharts";

import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "#components/chart";

const CONFIG = { desktop: { label: "Desktop" }, mobile: { label: "Mobile" } };

const MONTHS = [
  { desktop: 186, mobile: 80, month: "January" },
  { desktop: 305, mobile: 200, month: "February" },
  { desktop: 237, mobile: 120, month: "March" },
];

const JANUARY = "January, Desktop 186, Mobile 80";
const FEBRUARY = "February, Desktop 305, Mobile 200";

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

/** Collects each text the chart's live region takes, which is what a screen reader says. */
function listen(): Array<string> {
  const status = screen.getByRole("status");
  const said: Array<string> = [];
  const observer = new MutationObserver((records) => {
    said.push(...records.map(() => status.textContent).filter((text) => text !== ""));
  });

  observer.observe(status, { characterData: true, childList: true, subtree: true });
  onTestFinished(() => {
    observer.disconnect();
  });

  return said;
}

/** Moves the mouse over the chart, whose drawing is 320 wide, and waits for the frame Recharts answers in. */
async function moveMouse(clientX: number): Promise<void> {
  const chart = screen.getByRole("application");

  fireEvent.pointerMove(chart, { clientX, clientY: 100 });
  fireEvent.mouseMove(chart, { clientX, clientY: 100 });
  await act(async () => {
    await new Promise(requestAnimationFrame);
  });
}

/** Presses the mouse on an element. A browser does not show the focus this gives, but jsdom shows every focus. */
async function press(element: Element): Promise<void> {
  const matches = vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector) {
    return selector !== ":focus-visible" && this.closest(selector) === this;
  });

  await userEvent.click(element);
  matches.mockRestore();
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

describe("a chart's live region", () => {
  test("says each point the keys reach, once, with its heading, its series and their values", async () => {
    render(<Visitors />);

    const said = listen();

    await userEvent.tab();
    expect(said).toStrictEqual([JANUARY]);

    await userEvent.keyboard("{ArrowRight}");
    expect(said).toStrictEqual([JANUARY, FEBRUARY]);

    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(said).toStrictEqual([JANUARY, FEBRUARY, JANUARY]);
  });

  test("says a point that reads like the one before it, as in a small chart without an axis", async () => {
    render(
      <ChartContainer config={CONFIG}>
        <BarChart data={[{ desktop: 186 }, { desktop: 186 }]}>
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar dataKey="desktop" isAnimationActive={false} />
        </BarChart>
      </ChartContainer>,
    );

    const said = listen();

    await userEvent.tab();
    expect(said).toHaveLength(1);

    await userEvent.keyboard("{ArrowRight}");
    expect(said).toHaveLength(2);
    expect(said[1]).toBe(said[0]);

    // There is no third point.
    await userEvent.keyboard("{ArrowRight}");
    expect(said).toHaveLength(2);
  });

  test("says a point once, though the chart is drawn again or gets new data", async () => {
    const { rerender } = render(<Visitors />);

    await userEvent.tab();
    rerender(<Visitors />);
    expect(screen.getByRole("status")).toHaveTextContent(JANUARY);

    rerender(<Visitors data={MONTHS.map((month) => ({ ...month, desktop: month.desktop + 1 }))} />);
    expect(screen.getByText("187")).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  test("says a point again when Enter shows it again, and is empty while the tooltip is hidden", async () => {
    render(<Visitors />);

    const said = listen();

    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    await userEvent.keyboard("{Enter}");
    expect(said).toStrictEqual([JANUARY, JANUARY]);

    await userEvent.tab();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  test("says nothing when the mouse moves the tooltip, not even after a press", async () => {
    render(<Visitors />);

    const said = listen();

    await moveMouse(60);
    expect(screen.getByText("January", { selector: "div" })).toBeInTheDocument();

    await press(screen.getByRole("application"));
    await moveMouse(160);
    await moveMouse(300);
    expect(screen.getByText("March", { selector: "div" })).toBeInTheDocument();
    expect(said).toStrictEqual([]);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  test("says nothing when the mouse comes after a key that reached no other point", async () => {
    render(<Visitors />);
    await userEvent.tab();

    const said = listen();

    await userEvent.keyboard("{ArrowLeft}");
    await moveMouse(300);
    expect(screen.getByText("March", { selector: "div" })).toBeInTheDocument();
    expect(said).toStrictEqual([]);
  });

  test("says nothing when the mouse presses a slice, which Recharts gives the focus", async () => {
    render(
      <ChartContainer config={{ chrome: { label: "Chrome" }, safari: { label: "Safari" } }}>
        <PieChart>
          <ChartTooltip content={<ChartTooltipContent />} />
          <Pie
            data={[
              { browser: "chrome", visitors: 275 },
              { browser: "safari", visitors: 200 },
            ]}
            dataKey="visitors"
            isAnimationActive={false}
            nameKey="browser"
          />
        </PieChart>
      </ChartContainer>,
    );

    const said = listen();
    const slice = document.querySelector(".recharts-sector");

    if (slice === null) {
      throw new Error("The pie draws no slice.");
    }

    await press(slice);
    expect(slice).toHaveFocus();
    expect(screen.getByText("Chrome")).toBeInTheDocument();
    expect(said).toStrictEqual([]);

    await userEvent.unhover(slice);
    await userEvent.keyboard("{ArrowRight}");
    expect(said).toStrictEqual(["Safari 200"]);
  });

  test("says the month when the tooltip hides its heading, since the eye still has it on the axis", async () => {
    render(
      <Visitors>
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
      </Visitors>,
    );

    const said = listen();

    await userEvent.tab();
    expect(screen.getByText("January", { selector: "div" })).toHaveClass("sr-only", { exact: true });
    expect(said).toStrictEqual([JANUARY]);
  });

  test("says what a formatter puts in the heading and in the rows", async () => {
    render(
      <Visitors>
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value, name) => (
                <>
                  <i>{name}</i>
                  <span>{value}%</span>
                </>
              )}
              labelFormatter={(month) => <em>{month} 2026</em>}
            />
          }
        />
      </Visitors>,
    );

    const said = listen();

    await userEvent.tab();
    expect(said).toStrictEqual(["January 2026, desktop 186%, mobile 80%"]);
  });

  test("says a heading that stands in the only row, and a label that is an element", async () => {
    render(
      <ChartContainer config={{ desktop: { label: <b>Desktop</b> } }}>
        <BarChart data={MONTHS}>
          <XAxis dataKey="month" />
          <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
          <Bar dataKey="desktop" isAnimationActive={false} />
        </BarChart>
      </ChartContainer>,
    );

    const said = listen();

    await userEvent.tab();
    expect(said).toStrictEqual(["January Desktop 186"]);
  });

  test("says nothing for a chart without data", async () => {
    render(<Visitors data={[]} />);

    const said = listen();

    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("application")).toHaveFocus();
    expect(said).toStrictEqual([]);
  });

  test("says nothing for a tooltip that is drawn on its own", () => {
    render(
      <ChartContainer config={CONFIG}>
        <ChartTooltipContent
          active
          label="January"
          payload={[{ dataKey: "desktop", graphicalItemId: "desktop", name: "desktop", value: 186 }]}
        />
      </ChartContainer>,
    );

    expect(screen.getByText("186")).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  test("leaves the handlers of the chart's owner in place", async () => {
    const onFocusCapture = vi.fn();
    const onKeyDownCapture = vi.fn();
    const onPointerMoveCapture = vi.fn();

    render(
      <Visitors
        onFocusCapture={onFocusCapture}
        onKeyDownCapture={onKeyDownCapture}
        onPointerMoveCapture={onPointerMoveCapture}
      />,
    );

    const said = listen();

    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await moveMouse(60);
    expect(onFocusCapture).toHaveBeenCalledTimes(1);
    expect(onKeyDownCapture).toHaveBeenCalledTimes(1);
    expect(onPointerMoveCapture).toHaveBeenCalledTimes(1);
    expect(said).toStrictEqual([JANUARY, FEBRUARY]);
  });
});
