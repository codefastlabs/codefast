import { SearchIcon, XIcon } from "lucide-react";
import { useComposedRefs, useControllableState } from "radix-ui/internal";
import type { ComponentProps, JSX } from "react";
import { useRef } from "react";

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "#components/input-group";

// ── Component: InputSearch ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface InputSearchProps extends Omit<
  ComponentProps<typeof InputGroupInput>,
  "defaultValue" | "onChange" | "type" | "value"
> {
  /**
   * The accessible name of the button that clears the query.
   *
   * @defaultValue `"Clear search"`
   */
  clearLabel?: string | undefined;
  /**
   * The text at the start, when `value` does not decide it.
   */
  defaultValue?: string;
  /**
   * Called with the new text, which is empty after a clear; not with an event.
   */
  onChange?: (value?: string) => void;
  /**
   * The text, for an app that keeps it itself.
   */
  value?: string;
}

/**
 * @since 0.3.16-canary.0
 */
function InputSearch({
  className,
  clearLabel = "Clear search",
  defaultValue,
  disabled,
  onChange,
  readOnly,
  ref,
  value: valueProperty,
  ...props
}: InputSearchProps): JSX.Element {
  const [value, setValue] = useControllableState<string | undefined>({
    defaultProp: defaultValue,
    prop: valueProperty,
    ...(onChange === undefined ? {} : { onChange }),
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const composedRef = useComposedRefs(ref, inputRef);

  return (
    <InputGroup className={className} data-disabled={disabled ? "true" : undefined} data-slot="input-search">
      <InputGroupAddon align="inline-start">
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        ref={composedRef}
        disabled={disabled}
        readOnly={readOnly}
        type="search"
        value={value ?? ""}
        onChange={(event) => {
          setValue(event.target.value);
        }}
        {...props}
      />
      {value ? (
        <InputGroupButton
          aria-label={clearLabel}
          className="rounded-full"
          data-slot="input-search-clear"
          disabled={disabled || readOnly}
          size="icon-sm"
          type="button"
          variant="ghost"
          onClick={() => {
            setValue("");
            // The button unmounts with the text it clears, which would drop focus to the body.
            inputRef.current?.focus();
          }}
        >
          <XIcon />
        </InputGroupButton>
      ) : null}
    </InputGroup>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { InputSearch };
export type { InputSearchProps };
