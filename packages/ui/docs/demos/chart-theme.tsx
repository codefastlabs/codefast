import type { ChartConfig } from "@codefast/ui/chart";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@codefast/ui/chart";
import { CartesianGrid, Line, LineChart, XAxis } from "recharts";

const chartData = [
  { month: "January", signups: 120 },
  { month: "February", signups: 168 },
  { month: "March", signups: 142 },
  { month: "April", signups: 210 },
  { month: "May", signups: 254 },
  { month: "June", signups: 231 },
];

const chartConfig = {
  signups: {
    label: "Sign-ups",
    theme: { dark: "oklch(0.8 0.15 160)", light: "oklch(0.5 0.15 160)" },
  },
} satisfies ChartConfig;

export default function ChartTheme() {
  return (
    <ChartContainer className="h-44 w-80" config={chartConfig}>
      <LineChart accessibilityLayer aria-label="Sign-ups by month" data={chartData} margin={{ left: 12, right: 12 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          axisLine={false}
          dataKey="month"
          tickFormatter={(value: string) => value.slice(0, 3)}
          tickLine={false}
          tickMargin={8}
        />
        <ChartTooltip content={<ChartTooltipContent indicator="dashed" />} cursor={false} />
        <Line dataKey="signups" dot={false} stroke="var(--color-signups)" strokeWidth={2} type="monotone" />
      </LineChart>
    </ChartContainer>
  );
}
