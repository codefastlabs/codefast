import { Field, FieldLabel } from "@codefast/ui/field";
import { InputPassword } from "@codefast/ui/input-password";
import { CheckIcon, DotIcon } from "lucide-react";
import { useId, useState } from "react";

const RULES = [
  { isMet: (password: string) => password.length >= 12, text: "At least 12 characters" },
  { isMet: (password: string) => /\d/.test(password), text: "A number" },
  { isMet: (password: string) => /[^\p{L}\p{N}\s]/u.test(password), text: "A symbol, such as ! or ?" },
];

export default function InputPasswordRules() {
  const id = useId();
  const [password, setPassword] = useState("sunrise7");

  return (
    <Field className="w-72">
      <FieldLabel htmlFor={id}>New password</FieldLabel>
      <InputPassword
        aria-describedby={`${id}-rules`}
        autoComplete="new-password"
        id={id}
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
        }}
      />
      <ul className="grid gap-1 text-sm" id={`${id}-rules`}>
        {RULES.map(({ isMet, text }) => (
          <li className="flex items-center gap-2" key={text}>
            {isMet(password) ? (
              <CheckIcon className="size-4 text-success" />
            ) : (
              <DotIcon className="size-4 text-muted-foreground" />
            )}
            {text}
            <span className="sr-only">{isMet(password) ? "(met)" : "(not met)"}</span>
          </li>
        ))}
      </ul>
    </Field>
  );
}
