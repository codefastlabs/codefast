import type { JSX } from "react";
import { useId } from "react";

/**
 * One setting's values as a row of chips: native radios, so arrow keys and the single tab stop come from the browser.
 */
export function ChoiceGroup<Value extends string>({
  hint,
  inline = false,
  label,
  labels,
  onChange,
  options,
  value,
}: {
  /** What the setting is in code, beside its label. */
  readonly hint?: string | undefined;
  /** Whether the label sits beside the chips; below 768px it always sits above them. */
  readonly inline?: boolean | undefined;
  readonly label: string;
  /** What each value reads as, when not itself. */
  readonly labels?: Readonly<Record<Value, string>> | undefined;
  readonly onChange: (value: Value) => void;
  readonly options: ReadonlyArray<Value>;
  readonly value: Value;
}): JSX.Element {
  const name = useId();
  const labelId = useId();

  return (
    <div
      aria-labelledby={labelId}
      className={`flex min-w-0 flex-col items-start gap-2 ${inline ? "md:flex-row md:items-center" : ""}`}
      role="radiogroup"
    >
      <span className="text-sm font-medium" id={labelId}>
        {label}
        {hint === undefined ? null : <span className="font-normal text-muted-foreground"> — {hint}</span>}
      </span>
      <div className="-my-1 max-w-full overflow-x-auto py-1">
        <div className="inline-flex w-max gap-1">
          {options.map((option) => (
            <label
              className={`hit-area relative flex min-h-9 cursor-pointer items-center rounded-md px-3 text-sm whitespace-nowrap text-muted-foreground hover:bg-muted/50 has-checked:bg-muted has-checked:text-foreground has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ring ${labels === undefined ? "font-mono" : ""}`}
              key={option}
            >
              <input
                checked={option === value}
                className="sr-only"
                name={name}
                type="radio"
                value={option}
                onChange={(event) => {
                  event.currentTarget.parentElement?.scrollIntoView({ block: "nearest", inline: "nearest" });
                  onChange(option);
                }}
              />
              {labels?.[option] ?? option}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
