// #region usage
import { Calendar } from "@codefast/ui/calendar";
import { useState } from "react";

const TODAY = new Date(2025, 5, 12);
const SELECTED = new Date(2025, 5, 18);
// #endregion

export default function CalendarDemo() {
  // #region usage
  const [date, setDate] = useState<Date | undefined>(SELECTED);
  // #endregion

  return (
    // #region usage
    <Calendar
      className="rounded-lg border"
      defaultMonth={SELECTED}
      mode="single"
      selected={date}
      today={TODAY}
      onSelect={setDate}
    />
    // #endregion
  );
}
