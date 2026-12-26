import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import {
  Bar,
  BarChart,
  Brush,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
} from "recharts";

import { Card } from "#components/card";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "#components/chart";

const CONFIG = { desktop: { label: "Desktop" }, mobile: { label: "Mobile" } };

const MONTHS = [
  { desktop: 186, mobile: 80, month: "January" },
  { desktop: 305, mobile: 200, month: "February" },
  { desktop: 237, mobile: 120, month: "March" },
];

const JANUARY = "January, Desktop 186, Mobile 80";
const FEBRUARY = "February, Desktop 305, Mobile 200";
const MARCH = "March, Desktop 237, Mobile 120";

/** Three axes start at zero, and so does the count that Recharts hands on where a chart has no axis. */
const POINTS = [
  { date: new Date(2026, 0, 1), desktop: 186, hour: 0, minute: 0, time: "00:00", year: 2021 },
  { date: new Date(2026, 0, 2), desktop: 305, hour: 1, minute: 60, time: "01:00", year: 2022 },
];

const BROWSERS = [
  { browser: "chrome", visitors: 275 },
  { browser: "safari", visitors: 200 },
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

async function waitForFrame(): Promise<void> {
  await act(async () => {
    await new Promise(requestAnimationFrame);
  });
}

/** Moves the mouse over the chart, whose drawing is 320 wide, and waits for the frame Recharts answers in. */
async function moveMouse(clientX: number): Promise<void> {
  const chart = screen.getByRole("application");

  fireEvent.pointerMove(chart, { clientX, clientY: 100 });
  fireEvent.mouseMove(chart, { clientX, clientY: 100 });
  await waitForFrame();
}

/** Clicks the chart, or taps it, which moves no pointer, and waits for the frame Recharts answers in. */
async function clickChart(clientX: number, pointerType: "mouse" | "touch"): Promise<void> {
  const chart = screen.getByRole("application");
  const pointer = { bubbles: true, clientX, clientY: 100, pointerType };

  fireEvent(chart, new PointerEvent("pointerdown", pointer));
  fireEvent.mouseMove(chart, pointer);
  fireEvent(chart, new PointerEvent("click", pointer));
  await waitForFrame();
}

/** Goes back to the chart with the keyboard, from whatever comes after it. */
async function tabBack(): Promise<void> {
  await userEvent.tab({ shift: true });
  expect(screen.getByRole("application")).toHaveFocus();
  await waitForFrame();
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
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    const onPointerMoveCapture = vi.fn();

    render(<Visitors onFocus={onFocus} onKeyDown={onKeyDown} onPointerMoveCapture={onPointerMoveCapture} />);

    const said = listen();

    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await moveMouse(60);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onPointerMoveCapture).toHaveBeenCalledTimes(1);
    expect(said).toStrictEqual([JANUARY, FEBRUARY]);
  });
});

describe("the heading of a chart's tooltip", () => {
  const desktop = <Bar key="desktop" dataKey="desktop" isAnimationActive={false} />;
  const tooltip = <ChartTooltip key="tooltip" content={<ChartTooltipContent />} />;

  /** Goes to the chart with the keyboard, and reads what its live region says of the first point. */
  async function readFirstPoint(chart: ReactElement, config: ComponentProps<typeof ChartContainer>["config"] = CONFIG) {
    render(<ChartContainer config={config}>{chart}</ChartContainer>);
    await userEvent.tab();

    return screen.getByRole("status").textContent;
  }

  test.each([
    [
      "of years",
      "2021",
      <BarChart key="chart" data={POINTS}>
        <XAxis dataKey="year" />
        {tooltip}
        {desktop}
      </BarChart>,
    ],
    [
      "that starts at zero",
      "0",
      <BarChart key="chart" data={POINTS}>
        <XAxis dataKey="hour" />
        {tooltip}
        {desktop}
      </BarChart>,
    ],
    [
      "that works out its values",
      "0",
      <BarChart key="chart" data={POINTS}>
        <XAxis dataKey={({ time }: (typeof POINTS)[number]) => Number.parseInt(time, 10)} />
        {tooltip}
        {desktop}
      </BarChart>,
    ],
    [
      "that is hidden",
      "0",
      <BarChart key="chart" data={POINTS}>
        <XAxis hide dataKey="minute" />
        {tooltip}
        {desktop}
      </BarChart>,
    ],
    [
      "that is hidden and counts from zero",
      "0",
      <BarChart key="chart" data={POINTS}>
        <XAxis hide dataKey="hour" />
        {tooltip}
        {desktop}
      </BarChart>,
    ],
    [
      "that is hidden, works out its values and counts from zero",
      "0",
      <BarChart key="chart" data={POINTS}>
        <>
          <XAxis hide dataKey={({ time }: (typeof POINTS)[number]) => Number.parseInt(time, 10)} />
          {tooltip}
        </>
        {desktop}
      </BarChart>,
    ],
    [
      "beside bars that lie flat",
      "0",
      <BarChart key="chart" data={POINTS} layout="vertical">
        <XAxis type="number" />
        <YAxis dataKey={({ time }: (typeof POINTS)[number]) => Number.parseInt(time, 10)} type="category" />
        {tooltip}
        {desktop}
      </BarChart>,
    ],
    [
      "around a radar",
      "0",
      <RadarChart key="chart" data={POINTS}>
        <PolarAngleAxis dataKey="hour" />
        {tooltip}
        <Radar dataKey="desktop" isAnimationActive={false} />
      </RadarChart>,
    ],
    [
      "of radial bars",
      "0",
      <RadialBarChart key="chart" data={POINTS}>
        <PolarRadiusAxis dataKey="hour" type="category" />
        {tooltip}
        <RadialBar dataKey="desktop" isAnimationActive={false} />
      </RadialBarChart>,
    ],
    [
      "of dates",
      new Date(2026, 0, 1).toLocaleString(),
      <BarChart key="chart" data={POINTS}>
        <XAxis dataKey="date" />
        {tooltip}
        {desktop}
      </BarChart>,
    ],
  ])("is the value on an axis %s", async (_, heading, chart) => {
    expect(await readFirstPoint(chart)).toBe(`${heading}, Desktop 186`);
  });

  test.each([
    ["time", "00:00"],
    ["year", "2021"],
    ["hour", "0"],
  ])("is the %s on the axis for one bar on its own", async (dataKey, heading) => {
    const chart = (
      <BarChart data={POINTS}>
        <XAxis dataKey={dataKey} />
        <ChartTooltip content={<ChartTooltipContent />} shared={false} />
        {desktop}
      </BarChart>
    );

    expect(await readFirstPoint(chart)).toBe(`${heading}, Desktop 186`);
  });

  // The rows count from zero in one of their fields, which is no axis.
  test.each([
    [
      "bars",
      <BarChart key="chart" data={POINTS}>
        {tooltip}
        {desktop}
      </BarChart>,
    ],
    [
      "one bar on its own",
      <BarChart key="chart" data={POINTS}>
        <ChartTooltip content={<ChartTooltipContent />} shared={false} />
        {desktop}
      </BarChart>,
    ],
    [
      "a radar",
      <RadarChart key="chart" data={POINTS}>
        {tooltip}
        <Radar dataKey="desktop" isAnimationActive={false} />
      </RadarChart>,
    ],
    [
      "a radial bar",
      <RadialBarChart key="chart" data={POINTS}>
        {tooltip}
        <RadialBar dataKey="desktop" isAnimationActive={false} />
      </RadialBarChart>,
    ],
  ])("is not there without an axis, for %s", async (_, chart) => {
    expect(await readFirstPoint(chart)).toBe("Desktop 186");
  });

  test("is the name of the series over a slice, which has a name of its own", async () => {
    const chart = (
      <PieChart>
        {tooltip}
        <Pie data={MONTHS} dataKey="desktop" isAnimationActive={false} nameKey="month" />
      </PieChart>
    );

    expect(await readFirstPoint(chart)).toBe("Desktop, January 186");
  });

  test("is not there for a point of a scatter chart, which has a row for each axis", async () => {
    const chart = (
      <ScatterChart>
        <XAxis dataKey="year" type="number" />
        <YAxis dataKey="desktop" />
        {tooltip}
        <Scatter data={POINTS} isAnimationActive={false} />
      </ScatterChart>
    );

    expect(await readFirstPoint(chart, { ...CONFIG, year: { label: "Year" } })).toBe("Year 2021, Desktop 186");
  });

  test("is the label of the entry that a number names in the config", async () => {
    const chart = (
      <BarChart data={POINTS}>
        <XAxis dataKey="year" />
        {tooltip}
        {desktop}
      </BarChart>
    );

    expect(await readFirstPoint(chart, { ...CONFIG, 2021: { label: "The first year" } })).toBe(
      "The first year, Desktop 186",
    );
  });

  test("is the label that labelKey names, also over an axis of numbers", async () => {
    const chart = (
      <BarChart data={POINTS}>
        <XAxis dataKey="year" />
        <ChartTooltip content={<ChartTooltipContent labelKey="mobile" />} />
        {desktop}
      </BarChart>
    );

    expect(await readFirstPoint(chart)).toBe("Mobile, Desktop 186");
  });

  test.each([
    ["hour", 0],
    ["date", new Date(2026, 0, 1)],
  ])("is what labelFormatter makes of the %s, which it gets as it is in the data", async (dataKey, value) => {
    const labelFormatter = vi.fn(() => "Midnight");
    const chart = (
      <BarChart data={POINTS}>
        <XAxis dataKey={dataKey} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={labelFormatter} />} />
        {desktop}
      </BarChart>
    );

    expect(await readFirstPoint(chart)).toBe("Midnight, Desktop 186");
    expect(labelFormatter).toHaveBeenLastCalledWith(value, [expect.objectContaining({ dataKey: "desktop" })]);
  });
});

describe("a number in a chart's tooltip", () => {
  const views = 45_123;

  async function readFirstPoint(chart: ReactElement) {
    render(<ChartContainer config={{ views: { label: "Views" }, year: { label: "Year" } }}>{chart}</ChartContainer>);
    await userEvent.tab();

    return screen.getByRole("status").textContent;
  }

  test("has separators, and the unit of its series", async () => {
    const chart = (
      <BarChart data={[{ views, year: 2021 }]}>
        <XAxis dataKey="year" />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="views" isAnimationActive={false} unit=" a day" />
      </BarChart>
    );

    expect(await readFirstPoint(chart)).toBe(`2021, Views ${views.toLocaleString()} a day`);
  });

  test("has no separator for a year on an axis of a scatter chart", async () => {
    const chart = (
      <ScatterChart>
        <XAxis dataKey="year" type="number" />
        <YAxis dataKey="views" />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Scatter data={[{ views, year: 2021 }]} isAnimationActive={false} />
      </ScatterChart>
    );

    expect(await readFirstPoint(chart)).toBe(`Year 2021, Views ${views.toLocaleString()}`);
  });
});

describe("a chart's tooltip between the keyboard and the mouse", () => {
  test("shows and says its point again when the keyboard comes back, and the next key goes on from there", async () => {
    render(<Visitors />);

    const said = listen();

    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await userEvent.tab();
    expect(screen.queryByText("305")).not.toBeInTheDocument();

    await tabBack();
    expect(screen.getByText("305")).toBeInTheDocument();
    expect(said).toStrictEqual([JANUARY, FEBRUARY, FEBRUARY]);

    await userEvent.keyboard("{ArrowRight}");
    expect(said).toStrictEqual([JANUARY, FEBRUARY, FEBRUARY, MARCH]);
  });

  test("comes back without a key that the app around the chart could take for the person's", async () => {
    const onKeyDown = vi.fn();
    const onChartKeyDown = vi.fn();

    render(
      <Card onKeyDown={onKeyDown}>
        <Visitors onKeyDown={onChartKeyDown} />
      </Card>,
    );
    await userEvent.tab();
    await userEvent.tab();
    onKeyDown.mockClear();
    onChartKeyDown.mockClear();

    await tabBack();
    expect(screen.getByText("186")).toBeInTheDocument();
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(onChartKeyDown).not.toHaveBeenCalled();
  });

  test("stays hidden when Enter hides it in the same frame as the focus or an arrow", async () => {
    render(<Visitors />);

    const chart = screen.getByRole("application");

    act(() => {
      chart.focus();
    });
    fireEvent.keyDown(chart, { key: "Enter" });
    await waitForFrame();
    expect(screen.queryByText("186")).not.toBeInTheDocument();

    fireEvent.keyDown(chart, { key: "ArrowRight" });
    expect(screen.getByText("305")).toBeInTheDocument();

    fireEvent.keyDown(chart, { key: "Enter" });
    await waitForFrame();
    expect(screen.queryByText("305")).not.toBeInTheDocument();
  });

  test("stays hidden when the focus goes to the handle of a brush", async () => {
    render(
      <ChartContainer config={CONFIG}>
        <BarChart data={MONTHS}>
          <XAxis dataKey="month" />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar dataKey="desktop" isAnimationActive={false} />
          <Brush dataKey="month" />
        </BarChart>
      </ChartContainer>,
    );
    await userEvent.tab();
    expect(screen.getByText("186")).toBeInTheDocument();

    await userEvent.tab();
    await waitForFrame();
    expect(screen.getAllByRole("slider")[0]).toHaveFocus();
    expect(screen.queryByText("186")).not.toBeInTheDocument();
  });

  test("follows the keys while the mouse rests on the chart, and the mouse as soon as it moves", async () => {
    render(<Visitors />);
    await userEvent.tab();
    await moveMouse(300);
    expect(screen.getByText("237")).toBeInTheDocument();

    const said = listen();

    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByText("305")).toBeInTheDocument();
    expect(said).toStrictEqual([FEBRUARY]);

    await userEvent.keyboard("{ArrowLeft}");
    expect(said).toStrictEqual([FEBRUARY, JANUARY]);

    await moveMouse(301);
    expect(screen.getByText("237")).toBeInTheDocument();
    expect(said).toStrictEqual([FEBRUARY, JANUARY]);
  });

  test("follows the keys after a tap, which Recharts keeps until a pointer acts outside the chart", async () => {
    render(<Visitors />);
    await userEvent.tab();
    await clickChart(300, "touch");
    expect(screen.getByText("237")).toBeInTheDocument();

    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByText("305")).toBeInTheDocument();

    await clickChart(300, "touch");
    expect(screen.getByText("237")).toBeInTheDocument();
  });

  test("follows the keys after a click that it waits for, and goes back to the clicked point with the mouse", async () => {
    render(
      <Visitors>
        <ChartTooltip content={<ChartTooltipContent />} trigger="click" />
      </Visitors>,
    );
    await userEvent.tab();
    await clickChart(300, "mouse");
    expect(screen.getByText("237")).toBeInTheDocument();

    const said = listen();

    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByText("305")).toBeInTheDocument();
    expect(said).toStrictEqual([FEBRUARY]);

    await moveMouse(20);
    expect(screen.getByText("237")).toBeInTheDocument();
    expect(said).toStrictEqual([FEBRUARY]);
  });

  test("goes to the keyboard's point also with a key that finds no further one", async () => {
    render(<Visitors />);
    await userEvent.tab();
    await moveMouse(300);

    const said = listen();

    await userEvent.keyboard("{ArrowLeft}");
    await waitForFrame();
    expect(screen.getByText("186")).toBeInTheDocument();
    expect(said).toStrictEqual([JANUARY]);
  });

  test("shows its first point also with a content of the owner's", async () => {
    render(
      <Visitors>
        <ChartTooltip content={({ active, label }) => (active ? <b>{label}</b> : null)} />
      </Visitors>,
    );
    await userEvent.tab();
    await waitForFrame();
    expect(screen.getByText("January", { selector: "b" })).toBeInTheDocument();
  });

  test("goes to the keyboard's point when the focus comes while the mouse rests on the chart", async () => {
    render(<Visitors />);
    await moveMouse(300);

    const said = listen();

    await userEvent.tab();
    expect(said).toStrictEqual([JANUARY]);

    await userEvent.tab();
    await moveMouse(301);
    await tabBack();
    expect(said).toStrictEqual([JANUARY, JANUARY]);
  });

  test("goes from the slice under the mouse to the next one of the keyboard", async () => {
    render(
      <ChartContainer config={{ chrome: { label: "Chrome" }, safari: { label: "Safari" } }}>
        <PieChart>
          <ChartTooltip content={<ChartTooltipContent />} />
          <Pie data={BROWSERS} dataKey="visitors" isAnimationActive={false} nameKey="browser" rootTabIndex={-1} />
        </PieChart>
      </ChartContainer>,
    );

    const said = listen();
    const slice = document.querySelector(".recharts-sector");

    if (slice === null) {
      throw new Error("The pie draws no slice.");
    }

    await press(slice);
    await userEvent.keyboard("{ArrowRight}");
    expect(said).toStrictEqual(["Safari 200"]);
  });

  test("tells the chart once that the mouse gave the tooltip away, and never when the mouse is elsewhere", async () => {
    const onMouseLeave = vi.fn();

    render(
      <ChartContainer config={CONFIG}>
        <BarChart data={MONTHS} onMouseLeave={onMouseLeave}>
          <XAxis dataKey="month" />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar dataKey="desktop" isAnimationActive={false} />
        </BarChart>
      </ChartContainer>,
    );
    await userEvent.tab();
    await moveMouse(300);
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(onMouseLeave).toHaveBeenCalledTimes(1);

    await moveMouse(300);
    await userEvent.unhover(screen.getByRole("application"));
    onMouseLeave.mockClear();
    await userEvent.keyboard("{ArrowLeft}{Enter}");
    expect(onMouseLeave).not.toHaveBeenCalled();
  });

  test("leaves a key of the browser alone while the mouse rests on the chart", async () => {
    render(<Visitors />);
    await userEvent.tab();
    await moveMouse(300);
    await userEvent.keyboard("{Alt>}{ArrowRight}{/Alt}{Shift}");
    expect(screen.getByText("237")).toBeInTheDocument();
  });
});
