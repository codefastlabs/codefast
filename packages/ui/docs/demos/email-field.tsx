import { Button } from "@codefast/ui/button";
import { Field, FieldError, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { useId, useRef, useState } from "react";

export default function EmailField() {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [subscribed, setSubscribed] = useState<string>();

  return (
    <form
      className="grid w-80 max-w-full gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        const input = inputRef.current;

        if (input === null) {
          return;
        }

        const isEmail = input.value !== "" && input.validity.valid;

        setError(isEmail ? undefined : "Enter an email address, such as ada@example.com.");
        setSubscribed(isEmail ? input.value : undefined);

        if (!isEmail) {
          input.focus();
        }
      }}
    >
      <Field data-invalid={error !== undefined}>
        <FieldLabel htmlFor={id}>Email</FieldLabel>
        <Input
          ref={inputRef}
          aria-describedby={error === undefined ? undefined : `${id}-error`}
          aria-invalid={error !== undefined}
          id={id}
          type="email"
        />
        <FieldError id={`${id}-error`}>{error}</FieldError>
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit">Subscribe</Button>
        <output className="text-sm text-muted-foreground">
          {subscribed === undefined ? null : `Subscribed ${subscribed}.`}
        </output>
      </div>
    </form>
  );
}
