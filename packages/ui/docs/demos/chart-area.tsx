import type { ChartConfig } from "@codefast/ui/chart";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@codefast/ui/chart";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";

const chartData = [
  { month: "January", desktop: 186, mobile: 80 },
  { month: "February", desktop: 305, mobile: 200 },
  { month: "March", desktop: 237, mobile: 120 },
  { month: "April", desktop: 73, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "June", desktop: 214, mobile: 140 },
];

const chartConfig = {
  desktop: { color: "var(--chart-1)", label: "Desktop" },
  mobile: { color: "var(--chart-2)", label: "Mobile" },
} satisfies ChartConfig;

export default function ChartArea() {
  return (
    <ChartContainer className="h-52 w-80" config={chartConfig}>
      <AreaChart aria-label="Visitors by month" data={chartData} margin={{ left: 12, right: 12 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          axisLine={false}
          dataKey="month"
          tickFormatter={(value: string) => value.slice(0, 3)}
          tickLine={false}
          tickMargin={8}
        />
        <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
        <Area
          dataKey="desktop"
          fill="var(--color-desktop)"
          fillOpacity={0.4}
          stackId="visitors"
          stroke="var(--color-desktop)"
          type="monotone"
        />
        <Area
          dataKey="mobile"
          fill="var(--color-mobile)"
          fillOpacity={0.4}
          stackId="visitors"
          stroke="var(--color-mobile)"
          type="monotone"
        />
      </AreaChart>
    </ChartContainer>
  );
}
