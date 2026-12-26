// #region usage
import type { ChartConfig } from "@codefast/ui/chart";
import { ChartContainer } from "@codefast/ui/chart";
import { Bar, BarChart, XAxis } from "recharts";

const data = [
  { month: "Jan", visitors: 186 },
  { month: "Feb", visitors: 305 },
];

const config = { visitors: { color: "var(--chart-1)", label: "Visitors" } } satisfies ChartConfig;
// #endregion

export default function ChartUsage() {
  return (
    // #region usage
    <ChartContainer className="h-40 w-80" config={config}>
      <BarChart accessibilityLayer data={data} title="Visitors by month">
        <XAxis dataKey="month" />
        <Bar dataKey="visitors" fill="var(--color-visitors)" />
      </BarChart>
    </ChartContainer>
    // #endregion
  );
}
