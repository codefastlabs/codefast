import type { JSX } from "react";
import { useId } from "react";

/**
 * Props for {@link ChoiceGroup}.
 */
export interface ChoiceGroupProps<Value extends string> {
  readonly label: string;
  readonly onChange: (value: Value) => void;
  readonly options: ReadonlyArray<Value>;
  readonly value: Value;
  /** The options that are plain words; the others are names in the code, drawn as code. */
  readonly words?: ReadonlyArray<Value> | undefined;
}

/**
 * A question and its answers, as a row of radios: what a demo asks the visitor to pick.
 */
export function ChoiceGroup<Value extends string>({
  label,
  onChange,
  options,
  value,
  words = [],
}: ChoiceGroupProps<Value>): JSX.Element {
  const name = useId();
  const labelId = useId();

  return (
    <div aria-labelledby={labelId} className="flex flex-wrap items-center justify-between gap-2" role="radiogroup">
      <span className="text-sm font-medium" id={labelId}>
        {label}
      </span>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label className={words.includes(option) ? "segment" : "segment font-mono"} key={option}>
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
    </div>
  );
}
