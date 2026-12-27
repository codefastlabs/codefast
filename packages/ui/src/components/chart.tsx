import { Context } from "radix-ui/internal";
import type { ComponentProps, ComponentType, CSSProperties, JSX, ReactNode } from "react";
import {
  Children,
  createContext,
  isValidElement,
  use,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  ActiveLabel,
  DataKey,
  RechartsTheme,
  TooltipContentProps,
  TooltipPayloadEntry,
  TooltipProps,
  TooltipValueType,
} from "recharts";
import * as RechartsPrimitive from "recharts";

import { cn } from "#lib/utils";

// ── Type Definitions and Utilities ───────────────────────────────────────────────────────────────────────────────────

type ExtractProps<T> = T extends (props: infer P) => ReactNode ? P : never;

type MakeOptional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

type LegendContentProps = ExtractProps<RechartsPrimitive.LegendProps["content"]>;

interface AxisPartProps {
  readonly children?: ReactNode;
  readonly dataKey?: DataKey<unknown>;
}

// Read off the payload entry, since Recharts exports this type only from a deep path that `nodenext` cannot resolve.
type TooltipNameType = NonNullable<TooltipPayloadEntry["name"]>;

// ── Chart Configuration and Theme Constants ──────────────────────────────────────────────────────────────────────────

const THEMES = { dark: ".dark", light: "" } as const;

const INITIAL_DIMENSION = { height: 200, width: 320 } as const;

// A class colors the label, since Recharts would write a color inline. An `Area` takes this for a label of its own and
// draws it, so it has no text.
const DATA_LABEL = { style: { fill: "revert-layer" }, valueAccessor: () => undefined };

/**
 * The palette's colors for the parts of a chart that have none of their own. It holds no opacity, which a color of the
 * app's would take too, and a part that needs another line than its kind sets `--chart-line`.
 */
const CHART_THEME: RechartsTheme = {
  axis: { stroke: "var(--chart-line, var(--muted-foreground))" },
  barBackground: { fill: "var(--muted)" },
  brush: { fill: "var(--muted)", stroke: "var(--muted-foreground)" },
  cursor: { fill: "var(--muted)", stroke: "var(--border)" },
  errorBar: { stroke: "var(--foreground)", strokeWidth: 1.5 },
  graphicalItems: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"].map(
    (color) => ({ fill: color, label: DATA_LABEL, stroke: color }),
  ),
  grid: { fill: "none", stroke: "var(--chart-line, var(--border))" },
  pageBackground: "var(--background)",
  reference: {
    fill: "color-mix(in oklab, var(--muted-foreground) 40%, transparent)",
    stroke: "var(--chart-line, var(--muted-foreground))",
  },
  tooltip: {
    contentStyle: {
      backgroundColor: "var(--popover)",
      border: "1px solid var(--border)",
      color: "var(--popover-foreground)",
      margin: 0,
      padding: 10,
      whiteSpace: "nowrap",
    },
    itemStyle: { display: "block", paddingBlock: 4 },
    labelStyle: { margin: 0 },
  },
};

/** The parts of a chart that may read the heading of a tooltip from the data. */
const AXES: ReadonlySet<unknown> = new Set([
  RechartsPrimitive.PolarAngleAxis,
  RechartsPrimitive.PolarRadiusAxis,
  RechartsPrimitive.XAxis,
  RechartsPrimitive.YAxis,
]);

/** Where `Tab` stops to reach the points of a chart: its drawing, and each pie in it. */
const POINT_STOPS = ".recharts-surface, .recharts-pie";

/**
 * @since 0.3.16-canary.0
 */
type ChartConfig = Record<
  string,
  {
    label?: ReactNode;
    icon?: ComponentType;
  } & ({ color?: never; theme: Record<keyof typeof THEMES, string> } | { color?: string; theme?: never })
>;

// ── Context: ChartProvider ───────────────────────────────────────────────────────────────────────────────────────────

const CHART_PROVIDER_NAME = "ChartProvider";

// A type alias, since an interface cannot extend the type parameter `P` it scopes.
type ScopedProps<P> = P & { __scopeChart?: Context.Scope };

/** Which data point the tooltip is at, as Recharts counts them. */
type PointIndex = TooltipContentProps["activeIndex"];

interface TooltipReport {
  index: PointIndex;
  isShown: boolean;
  text: string;
}

/**
 * Value provided by Chart Context
 */
interface ChartContextValue {
  /**
   * The chart itself, whose parts tell which axes it has
   */
  chart: ReactNode;
  /**
   * Display configuration for the chart
   */
  config: ChartConfig;
  /**
   * Takes the tooltip each time it is drawn, and tells a screen reader its text if the keyboard asked for the point
   */
  reportTooltip: (tooltip: TooltipReport) => void;
}

const [createChartContext, createScope] = Context.createContextScope(CHART_PROVIDER_NAME);
/**
 * @since 0.18.0
 */
const createChartScope: Context.CreateScope = createScope;

const [ChartContextProvider, useChartContext] = createChartContext<ChartContextValue>(CHART_PROVIDER_NAME);

/** Whether the keyboard was the last to act on the chart around. */
const KeyboardChartContext = createContext(false);

// ── Component: Chart ─────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ChartContainerProps extends ComponentProps<"div"> {
  /**
   * The Recharts chart, such as a `BarChart`.
   */
  children: ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>["children"];
  /**
   * The label, the color and the icon of each series, by its data key; in a pie, of each slice, by its name.
   */
  config: ChartConfig;
  /**
   * The size the chart is drawn at before the browser has measured its box. The server sends the box empty.
   *
   * @defaultValue `{ height: 200, width: 320 }`
   */
  initialDimension?: {
    height: number;
    width: number;
  };
}

/**
 * @since 0.3.16-canary.0
 */
function ChartContainer({
  __scopeChart,
  children,
  className,
  config,
  id,
  initialDimension = INITIAL_DIMENSION,
  onFocus,
  onKeyDown,
  onPointerDownCapture,
  onPointerMoveCapture,
  ...props
}: ScopedProps<ChartContainerProps>): JSX.Element {
  // An app that has a theme for its charts keeps it.
  const theme = RechartsPrimitive.useRechartsTheme() ?? CHART_THEME;
  const uniqueId = useId();
  const chartId = `chart-${id ?? uniqueId.replace(/:/g, "")}`;
  const [isKeyboardLast, setIsKeyboardLast] = useState(false);
  const isPointAskedRef = useRef(false);
  // Undefined while nobody knows, as with a content that is not `ChartTooltipContent`.
  const isTooltipShownRef = useRef<boolean>(undefined);
  // Undefined while the keyboard was the last to act, or nobody was.
  const lastPointerTypeRef = useRef<string>(undefined);
  const nextFrameRef = useRef(0);
  const sentKeyRef = useRef<KeyboardEvent>(undefined);
  const statusRef = useRef<HTMLDivElement>(null);
  const toldIndexRef = useRef<PointIndex>(undefined);

  const reportTooltip = useCallback(({ index, isShown, text }: TooltipReport): void => {
    const status = statusRef.current;

    isTooltipShownRef.current = isShown;

    // Recharts draws a point again while it places the tooltip, and two points in a row may read the same.
    if (status !== null && (status.textContent !== text || toldIndexRef.current !== index)) {
      status.textContent = isPointAskedRef.current ? text : "";
      toldIndexRef.current = index;
      isPointAskedRef.current = false;
    }
  }, []);

  // Recharts shows the mouse's point until the mouse leaves, and a tapped one until a pointer acts outside the chart, so
  // a key changes nothing before that.
  const takeTooltipFromPointer = (target: Element): void => {
    const wrapper = findRecharts(target);

    if (lastPointerTypeRef.current !== undefined && isTooltipShownRef.current) {
      if (lastPointerTypeRef.current === "touch") {
        target.ownerDocument.dispatchEvent(new PointerEvent("pointermove", { pointerType: "touch" }));
      }

      wrapper?.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: wrapper.parentElement }));
    }

    lastPointerTypeRef.current = undefined;
    setIsKeyboardLast(true);
  };

  const takeTooltipFromKeyboard = (pointerType: string): void => {
    isPointAskedRef.current = false;
    lastPointerTypeRef.current = pointerType;
    setIsKeyboardLast(false);
  };

  // Recharts shows no point on a second visit, nor for a key that finds no further one. `Enter` shows the one it is at.
  const showTooltipIfHidden = (target: Element): void => {
    nextFrameRef.current = requestAnimationFrame(() => {
      if (isTooltipShownRef.current === false && target === target.ownerDocument.activeElement) {
        sentKeyRef.current = new KeyboardEvent("keydown", { bubbles: true, key: "Enter" });
        findRecharts(target)?.dispatchEvent(sentKeyRef.current);
        // A second `Enter` would hide the tooltip again.
        isTooltipShownRef.current = undefined;
      }
    });
  };

  return (
    <ChartContextProvider chart={children} config={config} reportTooltip={reportTooltip} scope={__scopeChart}>
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the chart inside has the role and the focus */}
      <div
        // Positioned, so that in a scrolling box the hidden live region cannot lengthen the page.
        className={cn(
          "relative flex aspect-video justify-center fill-muted-foreground text-xs [&_.recharts-area-area:not([fill-opacity])]:[fill-opacity:0.6] [&_.recharts-brush-traveller_line[stroke='#fff']]:stroke-background [&_.recharts-cartesian-grid]:[--chart-line:color-mix(in_oklab,var(--border)_50%,transparent)] [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-label-list]:fill-foreground [&_.recharts-label-list_text[style*='revert-layer']:not([class*='fill-'])]:stroke-background [&_.recharts-label-list_text[style*='revert-layer']:not([class*='fill-'])]:stroke-3 [&_.recharts-label-list_text[style*='revert-layer']:not([class*='fill-'])]:[paint-order:stroke] [&_.recharts-label-list_text[style*='revert-layer']:not([class*='fill-'])]:[stroke-linejoin:round] [&_.recharts-layer:not(.recharts-brush-traveller:focus-visible)]:outline-hidden [&_.recharts-polar-angle-axis-line]:[--chart-line:transparent] [&_.recharts-polar-angle-axis-tick-line]:[--chart-line:transparent] [&_.recharts-reference-area-rect]:[--chart-line:transparent] [&_.recharts-reference-area-rect:not([fill-opacity])]:[fill-opacity:0.5] [&_.recharts-sector]:outline-hidden [&_.recharts-surface]:outline-hidden [&_.recharts-surface:is(:focus-visible,:has(:focus-visible))]:outline-2 [&_.recharts-surface:is(:focus-visible,:has(:focus-visible))]:-outline-offset-2 [&_.recharts-surface:is(:focus-visible,:has(:focus-visible))]:outline-ring [&_.recharts-surface:is(:focus-visible,:has(:focus-visible))]:outline-solid [&_.recharts-wrapper:empty]:hidden",
          className,
        )}
        data-chart={chartId}
        data-slot="chart"
        {...props}
        // Owned: Recharts moves one tooltip for the keyboard and for the mouse. The last to act on the chart has it, and
        // only the keyboard asks to hear it. Recharts answers the focus and a key before they get here.
        onFocus={(event) => {
          onFocus?.(event);
          isPointAskedRef.current = event.target.matches(":focus-visible");

          if (isPointAskedRef.current && event.target.matches(POINT_STOPS)) {
            takeTooltipFromPointer(event.target);
            showTooltipIfHidden(event.target);
          }
        }}
        onKeyDown={(event) => {
          const isArrow = event.key === "ArrowLeft" || event.key === "ArrowRight";
          const target = event.target as Element;

          isPointAskedRef.current = true;

          // Nobody pressed this one, so it goes no further.
          if (event.nativeEvent === sentKeyRef.current) {
            event.stopPropagation();

            return;
          }

          onKeyDown?.(event);

          // With one of these held down, the key is the browser's.
          if (event.altKey || event.ctrlKey || event.metaKey) {
            return;
          }

          if (isArrow || event.key === "Enter") {
            // Else the check that an earlier event left for the next frame shows again what `Enter` just hid.
            cancelAnimationFrame(nextFrameRef.current);
            takeTooltipFromPointer(target);
          }

          if (isArrow) {
            showTooltipIfHidden(target);
          }
        }}
        // A tap moves no pointer.
        onPointerDownCapture={(event) => {
          onPointerDownCapture?.(event);
          takeTooltipFromKeyboard(event.pointerType);
        }}
        onPointerMoveCapture={(event) => {
          onPointerMoveCapture?.(event);
          takeTooltipFromKeyboard(event.pointerType);
        }}
      >
        <ChartStyle config={config} id={chartId} />
        <KeyboardChartContext value={isKeyboardLast}>
          <RechartsPrimitive.RechartsThemeProvider value={theme}>
            <RechartsPrimitive.ResponsiveContainer initialDimension={initialDimension}>
              {children}
            </RechartsPrimitive.ResponsiveContainer>
          </RechartsPrimitive.RechartsThemeProvider>
        </KeyboardChartContext>
        <div ref={statusRef} className="sr-only" data-slot="chart-status" role="status" />
      </div>
    </ChartContextProvider>
  );
}

// ── Component: ChartStyle ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface ChartStyleProps {
  /**
   * The colors to write, one CSS variable for each entry.
   */
  config: ChartConfig;
  /**
   * The chart's `data-chart` attribute, which the variables are written for.
   */
  id: string;
}

/**
 * @since 0.3.16-canary.0
 */
function ChartStyle({ config, id }: ChartStyleProps): ReactNode {
  const colorConfig = Object.entries(config).filter(([, itemConfig]) => itemConfig.theme ?? itemConfig.color);

  if (colorConfig.length === 0) {
    return null;
  }

  return (
    <style
      dangerouslySetInnerHTML={{
        __html: generateChartStyles(id, colorConfig),
      }}
    />
  );
}

// ── Component: ChartTooltip ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type ChartTooltipProps<TValue extends TooltipValueType, TName extends TooltipNameType> = TooltipProps<TValue, TName>;

/**
 * @since 0.3.16-canary.0
 */
function ChartTooltip({
  trigger = "hover",
  ...props
}: ChartTooltipProps<TooltipValueType, TooltipNameType>): JSX.Element {
  const isKeyboardLast = use(KeyboardChartContext);

  // Recharts holds on to a clicked point for good, whatever the keys do, and lets go of one that a hover shows.
  return <RechartsPrimitive.Tooltip trigger={isKeyboardLast ? "hover" : trigger} {...props} />;
}

// ── Component: ChartTooltipContent ───────────────────────────────────────────────────────────────────────────────────

const CHART_TOOLTIP_CONTENT_NAME = "ChartTooltipContent";

/**
 * @since 0.3.16-canary.0
 */
interface ChartTooltipContentProps<TValue extends TooltipValueType, TName extends TooltipNameType> extends Omit<
  MakeOptional<
    TooltipContentProps<TValue, TName>,
    "accessibilityLayer" | "active" | "activeIndex" | "coordinate" | "payload"
  >,
  "payload"
> {
  /**
   * Whether to leave out the swatch before each row.
   *
   * @defaultValue false
   */
  hideIndicator?: boolean;
  /**
   * Whether to hide the heading, which is the value on the axis. A screen reader still says it.
   *
   * @defaultValue false
   */
  hideLabel?: boolean;
  /**
   * The swatch before each row: a `dot`, a `line` or a `dashed` line.
   *
   * @defaultValue `"dot"`
   */
  indicator?: "dashed" | "dot" | "line";
  /**
   * The `config` entry whose label is the heading, in place of the value on the axis.
   */
  labelKey?: string;
  /**
   * The `config` entry that names each row: its key, or the data field that holds its key. Without it, the series names
   * the row.
   */
  nameKey?: string;
  /**
   * The color of every swatch, in place of the series' own.
   */
  color?: string | undefined;
  className?: string | undefined;
  /**
   * The rows, which Recharts passes in.
   */
  payload?: Array<TooltipPayloadEntry<TValue, TName>>;
}

/**
 * @since 0.3.16-canary.0
 */
function ChartTooltipContent<TValue extends TooltipValueType, TName extends TooltipNameType>({
  __scopeChart,
  active,
  activeIndex,
  axisId,
  className,
  color,
  formatter,
  hideIndicator = false,
  hideLabel = false,
  indicator = "dot",
  label,
  labelClassName,
  labelFormatter,
  labelKey,
  nameKey,
  payload = [],
}: ScopedProps<ChartTooltipContentProps<TValue, TName>>): ReactNode {
  const { chart, config, reportTooltip } = useChartContext(CHART_TOOLTIP_CONTENT_NAME, __scopeChart);
  const contentRef = useRef<HTMLDivElement>(null);
  const axisValue = useAxisValue({ activeIndex, axisId, chart, label, payload });

  // Reads the tooltip off the page, since `config`, `labelFormatter` and `formatter` may put any element in it.
  useEffect(() => {
    reportTooltip({
      index: activeIndex,
      isShown: active ?? false,
      text: contentRef.current === null ? "" : readTooltip(contentRef.current),
    });
  });

  const tooltipLabel = useMemo((): ReactNode => {
    if (payload.length === 0) {
      return null;
    }

    const item = payload[0];
    if (item === undefined) {
      return null;
    }
    const key = safeToString(labelKey ?? item.dataKey ?? item.name ?? "value");
    const isAxisValue = !labelKey && axisValue !== undefined;
    const value = isAxisValue
      ? (config[safeToString(axisValue)]?.label ?? axisValue)
      : getPayloadConfigFromPayload(config, item, key)?.label;
    // The name of the series is no heading for a row that has the same name.
    const isRepeated = !labelKey && !isAxisValue && value === getRowConfig(config, item, nameKey)?.label;

    if (!labelFormatter && (isRepeated || (!value && value !== 0))) {
      return null;
    }

    return (
      <div className={hideLabel ? "sr-only" : cn("font-medium", labelClassName)}>
        {labelFormatter ? labelFormatter(value, payload) : value instanceof Date ? value.toLocaleString() : value}
      </div>
    );
  }, [axisValue, labelFormatter, payload, hideLabel, labelClassName, config, labelKey, nameKey]);

  if (!active || payload.length === 0) {
    return null;
  }

  const nestLabel = payload.length === 1 && indicator !== "dot";
  // The rows of a scatter chart are places on its axes, and one such as a year has no separator.
  const useGrouping = isOnePoint(payload) ? "min2" : "auto";

  return (
    <div
      ref={contentRef}
      className={cn(
        "grid min-w-32 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl",
        className,
      )}
    >
      {nestLabel ? null : tooltipLabel}
      <div className="grid gap-1.5">
        {payload.map((item, index) => {
          const itemConfig = getRowConfig(config, item, nameKey);
          const indicatorColor =
            color ??
            (isRecord(item.payload) && "fill" in item.payload && typeof item.payload.fill === "string"
              ? item.payload.fill
              : undefined) ??
            item.color;

          return (
            <div
              key={index}
              className={cn(
                "flex w-full flex-wrap items-stretch gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5 [&>svg]:text-muted-foreground",
                indicator === "dot" && "items-center",
              )}
            >
              {formatter && item.value !== undefined && item.name ? (
                formatter(item.value, item.name, item, index, [item])
              ) : (
                <>
                  {itemConfig?.icon ? (
                    <itemConfig.icon />
                  ) : (
                    !hideIndicator && (
                      <div
                        className={cn("shrink-0 rounded-xs border-(--color-border) bg-(--color-bg)", {
                          "h-2.5 w-2.5": indicator === "dot",
                          "my-0.5": nestLabel && indicator === "dashed",
                          "w-0 border-[1.5px] border-dashed bg-transparent": indicator === "dashed",
                          "w-1": indicator === "line",
                        })}
                        style={
                          {
                            "--color-bg": indicatorColor,
                            "--color-border": indicatorColor,
                          } as CSSProperties
                        }
                      />
                    )
                  )}
                  <div
                    className={cn("flex flex-1 justify-between leading-none", nestLabel ? "items-end" : "items-center")}
                  >
                    <div className="grid gap-1.5">
                      {nestLabel ? tooltipLabel : null}
                      <span className="text-muted-foreground">{itemConfig?.label ?? item.name}</span>
                    </div>
                    {item.value != null && (
                      <span className="font-mono font-medium text-foreground tabular-nums">
                        {typeof item.value === "number"
                          ? item.value.toLocaleString(undefined, { useGrouping })
                          : safeToString(item.value)}
                        {item.unit}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Component: ChartLegend ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type ChartLegendProps = ComponentProps<typeof RechartsPrimitive.Legend>;

/**
 * @since 0.3.16-canary.0
 */
const ChartLegend: typeof RechartsPrimitive.Legend = RechartsPrimitive.Legend;

// ── Component: ChartLegendContent ────────────────────────────────────────────────────────────────────────────────────

const CHART_LEGEND_CONTENT_NAME = "ChartLegendContent";

/**
 * @since 0.3.16-canary.0
 */
interface ChartLegendContentProps extends Omit<ComponentProps<"div">, keyof LegendContentProps>, LegendContentProps {
  /**
   * Whether to show the color even for a series whose `config` has an icon.
   *
   * @defaultValue false
   */
  hideIcon?: boolean;
  /**
   * The data field that holds each slice's key in `config`; a pie needs it.
   */
  nameKey?: string;
}

/**
 * @since 0.3.16-canary.0
 */
function ChartLegendContent({
  __scopeChart,
  className,
  hideIcon = false,
  nameKey,
  payload,
  verticalAlign = "bottom",
}: ScopedProps<ChartLegendContentProps>): ReactNode {
  const { config } = useChartContext(CHART_LEGEND_CONTENT_NAME, __scopeChart);

  if (!payload?.length) {
    return null;
  }

  return (
    <div className={cn("flex items-center justify-center gap-4", verticalAlign === "top" ? "pb-3" : "pt-3", className)}>
      {payload.map((item, index) => {
        let key = "value";

        if (nameKey) {
          key = nameKey;
        } else if (item.dataKey != null) {
          key = safeToString(item.dataKey);
        }

        const itemConfig = getPayloadConfigFromPayload(config, item, key);

        return (
          <div key={index} className="flex items-center gap-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:text-muted-foreground">
            {itemConfig?.icon && !hideIcon ? (
              <itemConfig.icon />
            ) : (
              <div
                className="h-2 w-2 shrink-0 rounded-xs"
                style={{
                  backgroundColor: item.color,
                }}
              />
            )}
            {itemConfig?.label ?? item.value}
          </div>
        );
      })}
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────────

interface AxisValueOptions {
  activeIndex: PointIndex;
  axisId: TooltipContentProps["axisId"];
  chart: ReactNode;
  label: ActiveLabel;
  payload: ReadonlyArray<Pick<TooltipPayloadEntry, "payload">>;
}

/**
 * Finds the value on the axis that a tooltip is at, if there is one
 *
 * @remarks
 * A chart without an axis has a label too: the place of the point in the data, counted from 0. On an axis of dates the
 * label is a `Date`, which its type leaves out.
 */
function useAxisValue({ activeIndex, axisId, chart, label, payload }: AxisValueOptions): ActiveLabel {
  const layout = RechartsPrimitive.useCartesianChartLayout();
  const pointLabel = RechartsPrimitive.useActiveTooltipLabel();
  const xDomain = RechartsPrimitive.useXAxisDomain(axisId);
  const xTicks = RechartsPrimitive.useXAxisTicks(axisId);
  const yDomain = RechartsPrimitive.useYAxisDomain(axisId);
  const yTicks = RechartsPrimitive.useYAxisTicks(axisId);
  // Recharts leaves the label out where the tooltip is at one bar. A point of a scatter chart has a row for each axis.
  const value = label ?? (payload.length === 1 ? pointLabel : undefined);

  if (typeof value !== "number" || activeIndex !== String(value)) {
    return value;
  }

  const [domain, ticks] = layout === "vertical" ? [yDomain, yTicks] : [xDomain, xTicks];

  // A hidden axis draws no ticks. Without any axis, the domain is the count itself.
  if (layout !== undefined && (ticks !== undefined || domain?.some((entry, index) => entry !== index))) {
    return value;
  }

  // All that is left is a hidden axis that counts from 0, or one around a radar, of which Recharts tells nothing.
  return hasAxisAt(chart, payload[0]?.payload, value) ? value : undefined;
}

/**
 * Tells whether an axis among the parts of a chart reads the value from a row
 */
function hasAxisAt(parts: ReactNode, row: unknown, value: number): boolean {
  return Children.toArray(parts).some((part) => {
    if (!isValidElement<AxisPartProps>(part)) {
      return false;
    }

    const { children, dataKey } = part.props;

    if (!AXES.has(part.type)) {
      return hasAxisAt(children, row, value);
    }

    return (typeof dataKey === "function" ? dataKey(row) : isRecord(row) && row[String(dataKey)]) === value;
  });
}

/**
 * Tells whether the rows of a tooltip are all of one point, as in a scatter chart, where each axis has a row
 */
function isOnePoint(payload: ReadonlyArray<Pick<TooltipPayloadEntry, "graphicalItemId">>): boolean {
  return payload.length > 1 && payload.every(({ graphicalItemId }) => graphicalItemId === payload[0]?.graphicalItemId);
}

/**
 * Finds the element on which Recharts hears the mouse and the keys of a chart
 */
function findRecharts(target: Element): Element | null {
  return target.closest(".recharts-wrapper");
}

/**
 * Reads a tooltip as one sentence, with a comma after the heading and after each row
 */
function readTooltip(tooltip: Element): string {
  const lines = tooltip.querySelectorAll(":scope > :not(:last-child), :scope > :last-child > *");

  return Array.from(lines, readLine).filter(Boolean).join(", ");
}

/**
 * Reads the texts of a line, with a space between two unless they touch, as the two that React makes of `{value}%` do
 */
function readLine(line: Element): string {
  const walker = line.ownerDocument.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  let text = "";
  let previous: Node | null = null;

  while (walker.nextNode()) {
    const { currentNode } = walker;

    text += previous === null || previous.nextSibling === currentNode ? "" : " ";
    text += currentNode.textContent ?? "";
    previous = currentNode;
  }

  return text;
}

/**
 * Type guard to check if an unknown value is a record with string keys
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Safely gets a string value from a record by key
 */
function getStringValue(record: Record<string, unknown>, key: string): string | undefined {
  if (key in record) {
    const value = record[key];

    return typeof value === "string" ? value : undefined;
  }

  return undefined;
}

/**
 * Safely converts a value to string without type coercion
 */
function safeToString(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number") {
    return value.toString();
  }

  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "boolean") {
    return value.toString();
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  if (typeof value === "symbol") {
    return value.toString();
  }

  // For objects, arrays, functions, and other complex types, return empty string to avoid [object Object]
  return "";
}

/**
 * Finds the entry of the config that names a row of the tooltip
 */
function getRowConfig(
  config: ChartConfig,
  item: Pick<TooltipPayloadEntry, "dataKey" | "name">,
  nameKey: string | undefined,
): ChartConfig[string] | undefined {
  return getPayloadConfigFromPayload(config, item, safeToString(nameKey ?? item.name ?? item.dataKey ?? "value"));
}

function getPayloadConfigFromPayload(
  config: ChartConfig,
  payload: unknown,
  key: string,
): ChartConfig[string] | undefined {
  if (!isRecord(payload)) {
    return undefined;
  }

  const payloadPayload = isRecord(payload.payload) ? payload.payload : undefined;
  let configLabelKey: string = key;

  // Try to get the config key from the payload first
  const payloadValue = getStringValue(payload, key);

  if (payloadValue) {
    configLabelKey = payloadValue;
  } else if (payloadPayload) {
    // If not found in the payload, try the nested payload
    const nestedValue = getStringValue(payloadPayload, key);

    if (nestedValue) {
      configLabelKey = nestedValue;
    }
  }

  return configLabelKey in config ? config[configLabelKey] : config[key];
}

/**
 * Generates CSS custom property for a specific theme and config item
 */
function generateCssVariable(key: string, itemConfig: ChartConfig[string], theme: string): null | string {
  const color = itemConfig.theme?.[theme as keyof typeof itemConfig.theme] ?? itemConfig.color;

  return color ? `  --color-${key}: ${color};` : null;
}

/**
 * Generates CSS rules for a specific theme
 */
function generateThemeStyles(
  theme: string,
  prefix: string,
  id: string,
  colorConfig: Array<[string, ChartConfig[string]]>,
): string {
  const cssVariables = colorConfig
    .map(([key, itemConfig]) => generateCssVariable(key, itemConfig, theme))
    .filter(Boolean)
    .join("\n");

  return `${prefix} [data-chart=${id}] {\n${cssVariables}\n}`;
}

/**
 * Generates complete CSS styles for all themes
 */
function generateChartStyles(id: string, colorConfig: Array<[string, ChartConfig[string]]>): string {
  return Object.entries(THEMES)
    .map(([theme, prefix]) => generateThemeStyles(theme, prefix, id, colorConfig))
    .join("\n\n");
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export type {
  ChartConfig,
  ChartContainerProps,
  ChartLegendContentProps,
  ChartLegendProps,
  ChartStyleProps,
  ChartTooltipContentProps,
  ChartTooltipProps,
};

export {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartStyle,
  ChartTooltip,
  ChartTooltipContent,
  createChartScope,
};
