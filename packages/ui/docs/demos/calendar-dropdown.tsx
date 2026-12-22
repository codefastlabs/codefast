import { Calendar } from "@codefast/ui/calendar";
import { useState } from "react";

const BIRTHDAY = new Date(1990, 3, 21);

export default function CalendarDropdown() {
  const [date, setDate] = useState<Date | undefined>(BIRTHDAY);

  return (
    <Calendar
      captionLayout="dropdown"
      className="rounded-lg border"
      defaultMonth={BIRTHDAY}
      endMonth={new Date(2025, 11)}
      mode="single"
      selected={date}
      startMonth={new Date(1925, 0)}
      today={new Date(2025, 5, 12)}
      onSelect={setDate}
    />
  );
}
