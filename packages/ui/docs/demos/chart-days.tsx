import type { ChartConfig } from "@codefast/ui/chart";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@codefast/ui/chart";
import { ToggleGroup, ToggleGroupItem } from "@codefast/ui/toggle-group";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";

const DESKTOP = [
  222, 97, 167, 242, 373, 301, 245, 409, 59, 261, 327, 292, 342, 137, 120, 138, 446, 364, 243, 89, 137, 224, 138, 387,
  215, 75, 383, 122, 315, 454,
];
const MOBILE = [
  150, 180, 120, 260, 290, 340, 180, 320, 110, 190, 350, 210, 380, 220, 170, 190, 360, 410, 180, 150, 200, 170, 230,
  290, 250, 130, 420, 180, 240, 380,
];

const chartData = DESKTOP.map((desktop, index) => ({
  date: `2026-04-${String(index + 1).padStart(2, "0")}`,
  desktop,
  mobile: MOBILE[index] ?? 0,
}));

const chartConfig = {
  desktop: { color: "var(--chart-2)", label: "Desktop" },
  mobile: { color: "var(--chart-3)", label: "Mobile" },
  views: { label: "Page views" },
} satisfies ChartConfig;

const SERIES = ["desktop", "mobile"] as const;

// A date without a time is midnight in UTC, which is still the day before further west.
const shortDate = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

export default function ChartDays() {
  const [series, setSeries] = useState<(typeof SERIES)[number]>("desktop");

  return (
    <div className="flex w-120 flex-col gap-4">
      <ToggleGroup
        aria-label="Device"
        type="single"
        value={series}
        variant="outline"
        onValueChange={(value) => {
          setSeries(SERIES.find((name) => name === value) ?? series);
        }}
      >
        {SERIES.map((name) => (
          <ToggleGroupItem key={name} className="h-auto flex-col items-start gap-1 px-4 py-2" value={name}>
            <span className="text-xs text-muted-foreground">{chartConfig[name].label}</span>
            <span className="text-lg leading-none font-semibold tabular-nums">
              {chartData.reduce((sum, day) => sum + day[name], 0).toLocaleString("en-US")}
            </span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <ChartContainer className="h-44 w-full" config={chartConfig}>
        <BarChart aria-label={`Page views by day, ${chartConfig[series].label}`} data={chartData}>
          <CartesianGrid vertical={false} />
          <XAxis
            axisLine={false}
            dataKey="date"
            minTickGap={32}
            tickFormatter={(value: string) => shortDate.format(new Date(value))}
            tickLine={false}
            tickMargin={8}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                className="min-w-40"
                labelFormatter={(value) => (typeof value === "string" ? fullDate.format(new Date(value)) : value)}
                nameKey="views"
              />
            }
          />
          <Bar dataKey={series} fill={`var(--color-${series})`} />
        </BarChart>
      </ChartContainer>
    </div>
  );
}
