import { Calendar } from "@codefast/ui/calendar";
import { Field, FieldDescription, FieldError, FieldLabel } from "@codefast/ui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@codefast/ui/input-group";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@codefast/ui/popover";
import { CalendarIcon } from "lucide-react";
import { useId, useState } from "react";

const longFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long" });
const shortFormat = new Intl.DateTimeFormat("en-US");

/** Reads `June 1, 2025` or `6/1/2025`, the two forms the field asks for. */
function readDate(text: string): Date | undefined {
  const typed = text.trim().toLowerCase().replaceAll(/\b0/g, "");
  const date = new Date(typed);

  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  // `new Date` also reads a lone `1`, and June 31 as July 1. Those are not written back the way they were typed.
  return [longFormat.format(date).toLowerCase(), shortFormat.format(date)].includes(typed) ? date : undefined;
}

export default function CalendarTypedDate() {
  const id = useId();
  const labelId = `${id}-label`;
  const noteId = `${id}-note`;
  const [date, setDate] = useState<Date | undefined>(new Date(2025, 5, 1));
  const [text, setText] = useState("June 1, 2025");
  const [isWrong, setIsWrong] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  function readText() {
    const typedDate = readDate(text);

    setDate(typedDate);
    setText(typedDate ? longFormat.format(typedDate) : text);
    setIsWrong(!typedDate && text.trim() !== "");
  }

  return (
    <Field className="w-full max-w-72" data-invalid={isWrong}>
      <FieldLabel htmlFor={id} id={labelId}>
        Start date
      </FieldLabel>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverAnchor asChild>
          <InputGroup>
            <InputGroupInput
              aria-describedby={noteId}
              aria-invalid={isWrong}
              id={id}
              value={text}
              onBlur={readText}
              onChange={(event) => {
                setText(event.target.value);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  readText();
                }
              }}
            />
            <InputGroupAddon align="inline-end">
              <PopoverTrigger asChild>
                <InputGroupButton aria-label="Select date" size="icon-xs">
                  <CalendarIcon />
                </InputGroupButton>
              </PopoverTrigger>
            </InputGroupAddon>
          </InputGroup>
        </PopoverAnchor>
        <PopoverContent align="start" aria-labelledby={labelId} className="w-auto p-0">
          <Calendar
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- the popover moves the focus as it opens
            autoFocus
            mode="single"
            required
            selected={date}
            {...(date && { defaultMonth: date })}
            onSelect={(day) => {
              setDate(day);
              setText(longFormat.format(day));
              setIsWrong(false);
              setIsOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {isWrong ? (
        <FieldError id={noteId}>Write it like June 1, 2025 or 6/1/2025.</FieldError>
      ) : (
        <FieldDescription id={noteId}>Such as June 1, 2025 or 6/1/2025.</FieldDescription>
      )}
    </Field>
  );
}
