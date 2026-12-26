import { Button } from "@codefast/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@codefast/ui/command";
import { Field, FieldLabel } from "@codefast/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@codefast/ui/popover";
import { ChevronsUpDownIcon } from "lucide-react";
import { useId, useState } from "react";

const TIME_ZONES = Intl.supportedValuesOf("timeZone").map((id) => ({ id, name: id.replaceAll("_", " ") }));

export default function CommandCombobox() {
  const id = useId();
  const labelId = `${id}-label`;
  const [open, setOpen] = useState(true);
  const [timeZone, setTimeZone] = useState("Australia/Sydney");

  return (
    <Field className="w-64">
      <FieldLabel htmlFor={id} id={labelId}>
        Time zone
      </FieldLabel>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            aria-labelledby={`${labelId} ${id}`}
            className="justify-between font-normal"
            id={id}
            variant="outline"
          >
            {timeZone.replaceAll("_", " ")}
            <ChevronsUpDownIcon className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent aria-labelledby={labelId} className="w-(--radix-popover-trigger-width) p-0">
          <Command defaultValue={timeZone} label="Time zone">
            <CommandInput placeholder="Search time zones" />
            <CommandList>
              <CommandEmpty>No time zone found.</CommandEmpty>
              <CommandGroup>
                {TIME_ZONES.map((zone) => (
                  <CommandItem
                    key={zone.id}
                    data-checked={zone.id === timeZone}
                    keywords={[zone.name]}
                    value={zone.id}
                    onSelect={() => {
                      setTimeZone(zone.id);
                      setOpen(false);
                    }}
                  >
                    {zone.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </Field>
  );
}
