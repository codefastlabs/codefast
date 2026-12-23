import type { JSX } from "react";
import { useId } from "react";

/**
 * One prop's values as a row of chips: native radios, so arrow keys and the single tab stop come from the browser.
 */
export function ChoiceGroup<Value extends string>({
  label,
  onChange,
  options,
  value,
}: {
  readonly label: string;
  readonly onChange: (value: Value) => void;
  readonly options: ReadonlyArray<Value>;
  readonly value: Value;
}): JSX.Element {
  const name = useId();

  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend className="mb-1 font-mono text-xs text-muted-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            className="hit-area relative flex h-8 cursor-pointer items-center rounded-lg px-2.5 font-mono text-sm font-medium whitespace-nowrap [--hit-area-reach:0.25rem] hover:bg-muted/50 has-checked:bg-muted has-focus-visible:outline-2 has-focus-visible:outline-ring"
            key={option}
          >
            <input
              checked={option === value}
              className="sr-only"
              name={name}
              type="radio"
              value={option}
              onChange={() => {
                onChange(option);
              }}
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * A boolean prop as a switch.
 */
export function PropSwitch({
  checked,
  label,
  onChange,
}: {
  readonly checked: boolean;
  readonly label: string;
  readonly onChange: (checked: boolean) => void;
}): JSX.Element {
  return (
    <label className="flex cursor-pointer items-center gap-2 font-mono text-sm">
      <input
        checked={checked}
        className="peer sr-only"
        aria-checked={checked}
        role="switch"
        type="checkbox"
        onChange={() => {
          onChange(!checked);
        }}
      />
      <span
        aria-hidden
        className="relative h-5 w-9 rounded-full bg-input transition-colors peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring after:absolute after:start-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-background after:transition-transform peer-checked:after:translate-x-4 rtl:peer-checked:after:-translate-x-4"
      />
      {label}
    </label>
  );
}
