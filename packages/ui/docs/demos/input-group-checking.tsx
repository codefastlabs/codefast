import { Field, FieldLabel } from "@codefast/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@codefast/ui/input-group";
import { Spinner } from "@codefast/ui/spinner";
import { CheckIcon } from "lucide-react";
import { useId } from "react";

interface NameFieldProps {
  /** Whether the app is still waiting to hear if the name is free. */
  readonly checking: boolean;
  readonly label: string;
  readonly name: string;
}

function NameField({ checking, label, name }: NameFieldProps) {
  const id = useId();

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup>
        <InputGroupInput aria-describedby={`${id}-state`} autoComplete="off" defaultValue={name} id={id} />
        <InputGroupAddon align="inline-end">
          <output id={`${id}-state`}>{checking ? "Checking…" : "Available"}</output>
          {checking ? <Spinner /> : <CheckIcon className="text-success" />}
        </InputGroupAddon>
      </InputGroup>
    </Field>
  );
}

export default function InputGroupChecking() {
  return (
    <div className="flex w-72 flex-col gap-4">
      <NameField checking label="Username" name="ada" />
      <NameField checking={false} label="Team name" name="analytical-engines" />
    </div>
  );
}
