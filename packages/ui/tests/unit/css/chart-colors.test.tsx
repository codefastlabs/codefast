import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Brush,
  CartesianGrid,
  ErrorBar,
  Funnel,
  FunnelChart,
  Label,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  RechartsThemeProvider,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  Sankey,
  Scatter,
  ScatterChart,
  SunburstChart,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from "recharts";

import { ChartContainer } from "#components/chart";
import { addStylesheet } from "#tests/unit/support/stylesheet";

const CONFIG = { desktop: { label: "Desktop" } };

const MONTHS = [
  { desktop: 186, error: 20, month: "January" },
  { desktop: 305, error: 20, month: "February" },
  { desktop: 237, error: 20, month: "March" },
];

const BROWSERS = [
  { name: "Chrome", value: 275 },
  { name: "Safari", value: 200 },
];

const OWN = "rebeccapurple";

function draw(chart: ReactElement): HTMLElement {
  return render(<ChartContainer config={CONFIG}>{chart}</ChartContainer>).container;
}

/** Reads what stands in an attribute of each part that a selector finds, once for each value. */
function valuesOf(container: HTMLElement, selector: string, attribute: string): Array<string | null> {
  return [...new Set(Array.from(container.querySelectorAll(selector), (part) => part.getAttribute(attribute)))];
}

describe("the colors of a chart", () => {
  test.each([
    [
      "bars, with their axes, grid, background and errors",
      <BarChart data={MONTHS} key="bars">
        <CartesianGrid />
        <XAxis dataKey="month" label="Month" />
        <YAxis />
        <Bar background dataKey="desktop" isAnimationActive={false}>
          <LabelList position="top" />
          <ErrorBar dataKey="error" isAnimationActive={false} />
        </Bar>
      </BarChart>,
      ".recharts-errorBar line",
    ],
    [
      "a line with references and a brush",
      <LineChart data={MONTHS} key="line">
        <XAxis dataKey="month" />
        <YAxis />
        <ReferenceLine label="Goal" y={200} />
        <ReferenceArea x1="January" x2="February" />
        <ReferenceDot r={6} x="March" y={250} />
        <Line dataKey="desktop" isAnimationActive={false} />
        <Brush dataKey="month" height={20} />
      </LineChart>,
      ".recharts-brush-slide",
    ],
    [
      "an area",
      <AreaChart data={MONTHS} key="area">
        <Area dataKey="desktop" isAnimationActive={false} label />
      </AreaChart>,
      ".recharts-label-list text",
    ],
    [
      "a radar with its round axes",
      <RadarChart data={MONTHS} key="radar">
        <PolarGrid />
        <PolarAngleAxis dataKey="month" />
        <PolarRadiusAxis />
        <Radar dataKey="desktop" isAnimationActive={false} />
      </RadarChart>,
      ".recharts-polar-radius-axis text",
    ],
    [
      "round bars",
      <RadialBarChart data={MONTHS} innerRadius={20} key="radial">
        <RadialBar background dataKey="desktop" isAnimationActive={false} label={{ position: "insideStart" }} />
      </RadialBarChart>,
      ".recharts-radial-bar-background-sector",
    ],
    [
      "a pie",
      <PieChart key="pie">
        <Pie data={BROWSERS} dataKey="value" isAnimationActive={false} label>
          <Label position="center" value="475" />
        </Pie>
      </PieChart>,
      ".recharts-pie-label-text",
    ],
    [
      "a funnel",
      <FunnelChart key="funnel">
        <Funnel data={BROWSERS} dataKey="value" isAnimationActive={false}>
          <LabelList dataKey="name" position="right" />
        </Funnel>
      </FunnelChart>,
      ".recharts-trapezoid",
    ],
    [
      "points",
      <ScatterChart key="scatter">
        <XAxis dataKey="desktop" type="number" />
        <YAxis dataKey="error" />
        <Scatter data={MONTHS} isAnimationActive={false} />
      </ScatterChart>,
      ".recharts-symbols",
    ],
    [
      "a sankey",
      <Sankey
        data={{ links: [{ source: 0, target: 1, value: 5 }], nodes: [{ name: "In" }, { name: "Out" }] }}
        key="sankey"
      />,
      ".recharts-sankey-link",
    ],
    [
      "a treemap",
      <Treemap data={BROWSERS} dataKey="value" isAnimationActive={false} key="treemap" />,
      ".recharts-treemap-depth-1 path",
    ],
    [
      "a sunburst",
      <SunburstChart data={{ children: [...BROWSERS], name: "All", value: 475 }} key="sunburst" />,
      ".recharts-sector",
    ],
    [
      "the tooltip of Recharts and its cursor",
      <BarChart data={MONTHS} key="tooltip">
        <XAxis dataKey="month" />
        <Tooltip defaultIndex={1} />
        <Bar dataKey="desktop" isAnimationActive={false} />
      </BarChart>,
      ".recharts-default-tooltip",
    ],
  ])("are the palette's for %s", (_, chart, partAtLeast) => {
    const container = draw(chart);
    // Recharts writes these two on every chart; a class of the container colors them.
    const written = Array.from(
      container.querySelectorAll(
        ".recharts-wrapper *:not(.recharts-brush-traveller line[stroke='#fff'], .recharts-dot[stroke='#fff'])",
      ),
      (part) => [part.getAttribute("fill"), part.getAttribute("stroke"), part.getAttribute("style")].join(" "),
    );

    expect(container.querySelector(partAtLeast)).not.toBeNull();
    expect(written.filter((colors) => /#[\da-f]{3}|rgb|\bblack\b|\bwhite\b(?!-)/i.test(colors))).toEqual([]);
  });

  test("are the app's own where it gives a part one", () => {
    const container = draw(
      <LineChart data={MONTHS}>
        <CartesianGrid stroke={OWN} />
        <XAxis dataKey="month" stroke={OWN} />
        <YAxis tick={{ fill: OWN }} />
        <ReferenceLine stroke={OWN} y={200} />
        <ReferenceArea fill={OWN} x1="January" x2="February" />
        <Tooltip cursor={{ stroke: OWN }} defaultIndex={1} />
        <Line dataKey="desktop" isAnimationActive={false} stroke={OWN}>
          <LabelList fill={OWN} />
          <ErrorBar dataKey="error" isAnimationActive={false} stroke={OWN} />
        </Line>
        <Brush dataKey="month" fill={OWN} height={20} stroke={OWN} />
      </LineChart>,
    );

    for (const [selector, attribute] of [
      [".recharts-cartesian-grid line", "stroke"],
      [".recharts-xAxis line", "stroke"],
      [".recharts-xAxis-tick-labels text", "fill"],
      [".recharts-yAxis-tick-labels text", "fill"],
      [".recharts-reference-line line", "stroke"],
      [".recharts-reference-area path", "fill"],
      [".recharts-tooltip-cursor", "stroke"],
      [".recharts-line-curve", "stroke"],
      [".recharts-line-dot", "fill"],
      [".recharts-label-list text", "fill"],
      [".recharts-brush > rect:first-of-type", "fill"],
      [".recharts-brush-slide", "fill"],
    ] as const) {
      expect([selector, valuesOf(container, selector, attribute)]).toEqual([selector, [OWN]]);
    }
  });

  test("have no opacity that would thin out the app's own", () => {
    const container = draw(
      <LineChart data={MONTHS}>
        <XAxis dataKey="month" />
        <ReferenceArea fill={OWN} x1="January" x2="February" />
        <ReferenceDot fill={OWN} r={6} x="March" y={250} />
        <Line dataKey="desktop" isAnimationActive={false} />
      </LineChart>,
    );

    expect(valuesOf(container, `[fill="${OWN}"]`, "fill-opacity")).toEqual([null]);
  });

  test("are those of a theme that the app has for its charts", () => {
    const { container } = render(
      <RechartsThemeProvider value={{ graphicalItems: [{ fill: OWN }], grid: { stroke: OWN } }}>
        <ChartContainer config={CONFIG}>
          <BarChart data={MONTHS}>
            <CartesianGrid />
            <Bar dataKey="desktop" isAnimationActive={false} />
          </BarChart>
        </ChartContainer>
      </RechartsThemeProvider>,
    );

    expect(valuesOf(container, ".recharts-cartesian-grid line", "stroke")).toEqual([OWN]);
    expect(valuesOf(container, ".recharts-bar-rectangle path", "fill")).toEqual([OWN]);
  });

  test("leave the text of a label to its class, which an inline color would beat", () => {
    const container = draw(
      <BarChart data={MONTHS}>
        <XAxis dataKey="month">
          <Label className="fill-primary" value="Month" />
        </XAxis>
        <Bar dataKey="desktop" isAnimationActive={false}>
          <LabelList className="fill-primary" />
        </Bar>
      </BarChart>,
    );

    expect(valuesOf(container, "text.fill-primary", "style")).toEqual([null, "fill: revert-layer;"]);
  });

  test("do not make an area draw labels that nobody asked for", () => {
    const container = draw(
      <AreaChart data={MONTHS}>
        <Area dataKey="desktop" isAnimationActive={false} />
      </AreaChart>,
    );

    expect(container.querySelector(".recharts-area-area")).not.toBeNull();
    expect(container.querySelector("text")).toBeNull();
  });
});

describe("the classes that a chart puts on its parts", () => {
  beforeAll(async () => {
    await addStylesheet();
  });

  /** Reads what the classes give each part that a selector finds. jsdom does not go by the attributes of an SVG. */
  function stylesOf(container: HTMLElement, selector: string, property: string): Array<string> {
    return Array.from(container.querySelectorAll(selector), (part) =>
      getComputedStyle(part).getPropertyValue(property),
    );
  }

  test("put back the opacity that Recharts gives a surface, unless the app has set one", () => {
    const container = draw(
      <AreaChart data={MONTHS}>
        <XAxis dataKey="month" />
        <ReferenceArea x1="January" x2="February" />
        <ReferenceArea fillOpacity={0.1} x1="February" x2="March" />
        <Area dataKey="desktop" isAnimationActive={false} />
        <Area dataKey="error" fillOpacity={0.1} isAnimationActive={false} />
      </AreaChart>,
    );

    expect(stylesOf(container, ".recharts-area-area", "fill-opacity")).toEqual(["0.6", "1"]);
    expect(stylesOf(container, ".recharts-reference-area path", "fill-opacity")).toEqual(["0.5", "1"]);
  });

  test("hide the lines that Recharts draws at a round axis and around a reference area only in a theme", () => {
    const container = draw(
      <RadarChart data={MONTHS}>
        <PolarAngleAxis dataKey="month" />
        <PolarRadiusAxis />
      </RadarChart>,
    );
    const area = draw(
      <LineChart data={MONTHS}>
        <XAxis dataKey="month" />
        <ReferenceArea x1="January" x2="February" />
        <Line dataKey="desktop" isAnimationActive={false} />
      </LineChart>,
    );

    expect(stylesOf(container, ".recharts-polar-angle-axis-line", "--chart-line")).toEqual(["transparent"]);
    expect(new Set(stylesOf(container, ".recharts-polar-angle-axis-tick-line", "--chart-line"))).toEqual(
      new Set(["transparent"]),
    );
    expect(new Set(stylesOf(container, "text, .recharts-polar-radius-axis line", "--chart-line"))).toEqual(
      new Set([""]),
    );
    expect(stylesOf(area, ".recharts-reference-area path", "--chart-line")).toEqual(["transparent"]);
  });

  test("outline a label only while the app leaves its color open", () => {
    const container = draw(
      <BarChart data={MONTHS.slice(0, 1)}>
        <Bar dataKey="desktop" isAnimationActive={false}>
          <LabelList position="top" />
          <LabelList fill={OWN} position="center" />
          <LabelList position="insideBottom" style={{ fill: OWN }} />
          <LabelList className="fill-primary" position="insideTop" />
        </Bar>
      </BarChart>,
    );

    expect(stylesOf(container, ".recharts-label-list text", "stroke-width")).toEqual(["3", "1px", "1px", "1px"]);
  });
});
