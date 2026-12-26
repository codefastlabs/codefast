import type { CalendarDayButtonProps } from "@codefast/ui/calendar";
import { Calendar, CalendarDayButton } from "@codefast/ui/calendar";
import { useState } from "react";

function DayWithPrice({ children, ...props }: CalendarDayButtonProps) {
  const isWeekend = [0, 6].includes(props.day.date.getDay());
  const price = isWeekend ? "$95" : "$80";

  return (
    <CalendarDayButton {...props} aria-label={`${props["aria-label"]}, ${price}`}>
      {children}
      <small className="text-xs/none">{price}</small>
    </CalendarDayButton>
  );
}

export default function CalendarDayPrices() {
  const [date, setDate] = useState<Date | undefined>(new Date(2025, 5, 18));

  return (
    <Calendar
      className="w-full max-w-88 rounded-lg border"
      components={{ DayButton: DayWithPrice }}
      defaultMonth={new Date(2025, 5)}
      mode="single"
      selected={date}
      showOutsideDays={false}
      today={new Date(2025, 5, 12)}
      onSelect={setDate}
    />
  );
}
