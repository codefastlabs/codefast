import { Calendar } from "@codefast/ui/calendar";
import { useState } from "react";

const TODAY = new Date(2025, 5, 12);
const SELECTED = new Date(2025, 5, 18);

export default function CalendarDemo() {
  const [date, setDate] = useState<Date | undefined>(SELECTED);

  return (
    <Calendar
      className="rounded-lg border"
      defaultMonth={SELECTED}
      mode="single"
      selected={date}
      today={TODAY}
      onSelect={setDate}
    />
  );
}
