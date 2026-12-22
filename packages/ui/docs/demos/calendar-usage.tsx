// #region usage
import { Calendar } from "@codefast/ui/calendar";
import { useState } from "react";
// #endregion

export default function CalendarUsage() {
  // #region usage
  const [date, setDate] = useState<Date>();
  // #endregion

  return (
    // #region usage
    <Calendar mode="single" selected={date} onSelect={setDate} />
    // #endregion
  );
}
