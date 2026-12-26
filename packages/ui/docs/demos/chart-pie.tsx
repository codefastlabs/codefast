import type { ChartConfig } from "@codefast/ui/chart";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@codefast/ui/chart";
import { Label, Pie, PieChart } from "recharts";

const chartData = [
  { browser: "chrome", fill: "var(--color-chrome)", visitors: 275 },
  { browser: "safari", fill: "var(--color-safari)", visitors: 200 },
  { browser: "firefox", fill: "var(--color-firefox)", visitors: 187 },
  { browser: "other", fill: "var(--color-other)", visitors: 90 },
];

const chartConfig = {
  chrome: { color: "var(--chart-1)", label: "Chrome" },
  safari: { color: "var(--chart-2)", label: "Safari" },
  firefox: { color: "var(--chart-3)", label: "Firefox" },
  other: { color: "var(--muted-foreground)", label: "Other" },
} satisfies ChartConfig;

const total = chartData.reduce((sum, { visitors }) => sum + visitors, 0);

export default function ChartPie() {
  return (
    <ChartContainer className="h-64 w-72" config={chartConfig}>
      <PieChart aria-label="Visitors by browser">
        <ChartTooltip content={<ChartTooltipContent nameKey="browser" />} />
        <ChartLegend content={<ChartLegendContent nameKey="browser" />} />
        <Pie data={chartData} dataKey="visitors" innerRadius="65%" paddingAngle={2} rootTabIndex={-1}>
          <Label className="text-2xl font-semibold" fill="var(--foreground)" position="center" value={total} />
        </Pie>
      </PieChart>
    </ChartContainer>
  );
}
