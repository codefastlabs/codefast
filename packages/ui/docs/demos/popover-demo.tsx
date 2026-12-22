// #region usage
import { Button } from "@codefast/ui/button";
import { Field, FieldGroup, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@codefast/ui/popover";
import { useId } from "react";
// #endregion

export default function PopoverDemo() {
  // #region usage
  const id = useId();
  // #endregion

  return (
    // #region usage
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">Dimensions</Button>
      </PopoverTrigger>
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Dimensions</PopoverTitle>
          <PopoverDescription>Set the size of the layer in pixels.</PopoverDescription>
        </PopoverHeader>
        <FieldGroup className="gap-3">
          <Field orientation="horizontal">
            <FieldLabel className="w-16" htmlFor={`${id}-width`}>
              Width
            </FieldLabel>
            <Input defaultValue="320" id={`${id}-width`} inputMode="numeric" />
          </Field>
          <Field orientation="horizontal">
            <FieldLabel className="w-16" htmlFor={`${id}-height`}>
              Height
            </FieldLabel>
            <Input defaultValue="180" id={`${id}-height`} inputMode="numeric" />
          </Field>
        </FieldGroup>
      </PopoverContent>
    </Popover>
    // #endregion
  );
}
