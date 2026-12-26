import { Button } from "@codefast/ui/button";
import { Calendar, CalendarDayButton } from "@codefast/ui/calendar";
import { Field, FieldLabel } from "@codefast/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@codefast/ui/popover";
import { CalendarIcon } from "lucide-react";
import { useId, useState } from "react";

const TODAY = new Date(2025, 5, 12);

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long" });

export default function CalendarDatePicker() {
  const id = useId();
  const labelId = `${id}-label`;
  const [date, setDate] = useState<Date | undefined>(new Date(2025, 5, 18));
  const [isOpen, setIsOpen] = useState(true);

  return (
    <Field className="w-53">
      <FieldLabel htmlFor={id} id={labelId}>
        Delivery date
      </FieldLabel>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            aria-labelledby={`${labelId} ${id}`}
            className="justify-between font-normal"
            id={id}
            variant="outline"
          >
            {date ? dateFormat.format(date) : "Select a date"}
            <CalendarIcon className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" aria-labelledby={labelId} className="w-auto p-0">
          <Calendar
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- the popover moves the focus as it opens
            autoFocus
            // Without it, every render replaces the day buttons, and a click that has begun is lost.
            components={{ DayButton: CalendarDayButton }}
            mode="single"
            required
            selected={date}
            today={TODAY}
            {...(date && { defaultMonth: date })}
            onSelect={(day) => {
              setDate(day);
              setIsOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </Field>
  );
}
