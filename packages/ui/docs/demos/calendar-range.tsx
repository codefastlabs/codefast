import { Calendar } from "@codefast/ui/calendar";
import { useState } from "react";

const TODAY = new Date(2025, 5, 12);

interface DateRange {
  from: Date | undefined;
  to?: Date | undefined;
}

export default function CalendarRange() {
  const [range, setRange] = useState<DateRange | undefined>({
    from: new Date(2025, 5, 20),
    to: new Date(2025, 6, 4),
  });

  return (
    <Calendar
      className="rounded-lg border"
      defaultMonth={TODAY}
      disabled={{ before: TODAY }}
      mode="range"
      numberOfMonths={2}
      selected={range}
      today={TODAY}
      onSelect={setRange}
    />
  );
}
