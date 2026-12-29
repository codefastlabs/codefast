import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import userEvent from "@testing-library/user-event";
import type { FormEvent, ReactElement } from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { Checkbox } from "#components/checkbox";
import { CheckboxCards, CheckboxCardsItem } from "#components/checkbox-cards";
import { CheckboxGroup, CheckboxGroupItem } from "#components/checkbox-group";
import { InputNumber, InputNumberField } from "#components/input-number";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "#components/input-otp";
import { RadioCards, RadioCardsItem } from "#components/radio-cards";
import { RadioGroup, RadioGroupItem } from "#components/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#components/select";
import { Slider } from "#components/slider";
import { Switch } from "#components/switch";

const OPTIONS = ["a", "b", "c"];

/** A value as text, which the control keeps itself when it comes as `defaultValue`, and the app when as `value`. */
type GivenValue = { readonly onChange: (value: string) => void } & (
  | { readonly defaultValue: string; readonly value?: never }
  | { readonly defaultValue?: never; readonly value: string }
);

interface Field {
  readonly name: string;
  /** Changes the value from the first to the second one, as a person does. */
  readonly change: (user: UserEvent) => Promise<void>;
  readonly draw: (given: GivenValue) => ReactElement;
  readonly shown: () => string;
  /** The value at first, the one after `change`, and one that the app has saved. */
  readonly values: readonly [first: string, changed: string, saved: string];
}

const clickOn = (role: string, name: string) => async (user: UserEvent) => {
  await user.click(screen.getByRole(role, { name }));
};

const pressKey = (role: string, keys: string) => async (user: UserEvent) => {
  act(() => {
    screen.getByRole(role).focus();
  });
  await user.keyboard(keys);
};

const isOn = (role: string) => () => (screen.getByRole(role).ariaChecked === "true" ? "on" : "");
const namesOf = (role: string) => () =>
  screen
    .queryAllByRole(role, { checked: true })
    .map((item) => item.ariaLabel ?? item.textContent)
    .join(" ");

const CHECKBOX: Field = {
  name: "Checkbox",
  change: clickOn("checkbox", "Field"),
  draw: ({ defaultValue, onChange, value }) => (
    <Checkbox
      aria-label="Field"
      name="field"
      onCheckedChange={(checked) => {
        onChange(checked === true ? "on" : "");
      }}
      {...(value === undefined ? { defaultChecked: defaultValue === "on" } : { checked: value === "on" })}
    />
  ),
  shown: isOn("checkbox"),
  values: ["", "on", "on"],
};

const SLIDER: Field = {
  name: "Slider",
  change: pressKey("slider", "{ArrowRight}"),
  draw: ({ defaultValue, onChange, value }) => (
    <Slider
      aria-label="Field"
      name="field"
      onValueChange={(values) => {
        onChange(values.join(" "));
      }}
      {...(value === undefined ? { defaultValue: [Number(defaultValue)] } : { value: [Number(value)] })}
    />
  ),
  shown: () => screen.getByRole("slider").ariaValueNow ?? "",
  values: ["10", "11", "30"],
};

/** Every control that a form can reset and whose value an app can hold. */
const FIELDS: ReadonlyArray<Field> = [
  CHECKBOX,
  {
    name: "Switch",
    change: clickOn("switch", "Field"),
    draw: ({ defaultValue, onChange, value }) => (
      <Switch
        aria-label="Field"
        name="field"
        onCheckedChange={(checked) => {
          onChange(checked ? "on" : "");
        }}
        {...(value === undefined ? { defaultChecked: defaultValue === "on" } : { checked: value === "on" })}
      />
    ),
    shown: isOn("switch"),
    values: ["", "on", "on"],
  },
  {
    name: "RadioGroup",
    change: clickOn("radio", "b"),
    draw: ({ onChange, ...given }) => (
      <RadioGroup name="field" onValueChange={onChange} {...given}>
        {OPTIONS.map((option) => (
          <RadioGroupItem key={option} aria-label={option} value={option} />
        ))}
      </RadioGroup>
    ),
    shown: namesOf("radio"),
    values: ["a", "b", "c"],
  },
  {
    name: "RadioCards",
    change: clickOn("radio", "b"),
    draw: ({ onChange, ...given }) => (
      <RadioCards name="field" onValueChange={onChange} {...given}>
        {OPTIONS.map((option) => (
          <RadioCardsItem key={option} aria-label={option} value={option} />
        ))}
      </RadioCards>
    ),
    shown: namesOf("radio"),
    values: ["a", "b", "c"],
  },
  {
    name: "CheckboxGroup",
    change: clickOn("checkbox", "b"),
    draw: ({ defaultValue, onChange, value }) => (
      <CheckboxGroup
        name="field"
        onValueChange={(values) => {
          onChange(values.join(" "));
        }}
        {...(value === undefined ? { defaultValue: defaultValue.split(" ") } : { value: value.split(" ") })}
      >
        {OPTIONS.map((option) => (
          <CheckboxGroupItem key={option} aria-label={option} value={option} />
        ))}
      </CheckboxGroup>
    ),
    shown: namesOf("checkbox"),
    values: ["a", "a b", "c"],
  },
  {
    name: "CheckboxCards",
    change: clickOn("checkbox", "b"),
    draw: ({ defaultValue, onChange, value }) => (
      <CheckboxCards
        name="field"
        onValueChange={(values) => {
          onChange(values.join(" "));
        }}
        {...(value === undefined ? { defaultValue: defaultValue.split(" ") } : { value: value.split(" ") })}
      >
        {OPTIONS.map((option) => (
          <CheckboxCardsItem key={option} aria-label={option} value={option} />
        ))}
      </CheckboxCards>
    ),
    shown: namesOf("checkbox"),
    values: ["a", "a b", "c"],
  },
  SLIDER,
  {
    name: "Select",
    change: pressKey("combobox", "b"),
    draw: ({ onChange, ...given }) => (
      <Select name="field" onValueChange={onChange} {...given}>
        <SelectTrigger aria-label="Field">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {OPTIONS.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    ),
    shown: () => screen.getByRole("combobox").textContent,
    values: ["a", "b", "c"],
  },
  {
    name: "InputNumber",
    change: pressKey("spinbutton", "{ArrowUp}"),
    draw: ({ defaultValue, onChange, value }) => (
      <InputNumber
        onChange={(number) => {
          onChange(String(number));
        }}
        {...(value === undefined ? { defaultValue: Number(defaultValue) } : { value: Number(value) })}
      >
        <InputNumberField aria-label="Field" name="field" />
      </InputNumber>
    ),
    shown: () => screen.getByRole<HTMLInputElement>("spinbutton").value,
    values: ["1", "2", "30"],
  },
  {
    name: "InputOTP",
    change: pressKey("textbox", "3"),
    draw: (given) => (
      <InputOTP aria-label="Field" maxLength={3} name="field" {...given}>
        <InputOTPGroup>
          <InputOTPSlot index={0} />
          <InputOTPSlot index={1} />
          <InputOTPSlot index={2} />
        </InputOTPGroup>
      </InputOTP>
    ),
    shown: () => screen.getByRole<HTMLInputElement>("textbox").value,
    values: ["12", "123", "98"],
  },
];

interface SettingsProps {
  readonly field: Field;
  readonly isHeld: boolean;
  readonly onChange: (value: string) => void;
  /** The app's answer to a reset, with which it can set the value that it holds. */
  readonly onReset?: (event: FormEvent, setValue: (value: string) => void) => void;
}

function Settings({ field, isHeld, onChange, onReset }: SettingsProps): ReactElement {
  const [first] = field.values;
  const [value, setValue] = useState(first);

  return (
    <form
      aria-label="Settings"
      onReset={(event) => {
        onReset?.(event, setValue);
      }}
    >
      {field.draw({
        onChange: (nextValue) => {
          onChange(nextValue);
          setValue(nextValue);
        },
        ...(isHeld ? { value } : { defaultValue: first }),
      })}
      <button type="reset">Reset</button>
    </form>
  );
}

function sent(): string {
  const values = new FormData(screen.getByRole<HTMLFormElement>("form")).getAll("field");

  return values.filter((value) => typeof value === "string").join(" ");
}

/** What the app does with the event besides its answer to the reset. */
const WAYS: ReadonlyArray<[string, (event: FormEvent) => void]> = [
  ["", () => {}],
  [
    ", also when the app stops the event",
    (event) => {
      event.stopPropagation();
    },
  ],
];

/** Listens for a reset outside React, as an app can, for the length of a test. */
function listen(node: EventTarget, listener: (event: Event) => void, options?: AddEventListenerOptions): void {
  node.addEventListener("reset", listener, options);
  onTestFinished(() => {
    node.removeEventListener("reset", listener, options);
  });
}

/** Waits for the task in which Radix answers a reset that the app has stopped. */
async function waitForAnswer(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 10);
    });
  });
}

beforeEach(() => {
  // A control in a form measures itself and scrolls to an option, and a code asks what is under it: jsdom does neither.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      disconnect(): void {}
      observe(): void {}
      unobserve(): void {}
    },
  );
  document.elementFromPoint = (): null => null;
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  Reflect.deleteProperty(document, "elementFromPoint");
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

// The first to run: the controls of the others leave a listener on the document.
describe("a checkbox that the app holds, away from its form", () => {
  /** A layer that comes on the page after its children, as many layers do. */
  function Layer({ children }: { readonly children: ReactElement }): ReactElement {
    const [element] = useState(() => document.createElement("div"));

    useEffect(() => {
      document.body.append(element);

      return (): void => {
        element.remove();
      };
    }, [element]);

    return createPortal(children, element);
  }

  test("stays when `form` ties it to a form outside its layer", async () => {
    const handleChange = vi.fn<(checked: boolean | "indeterminate") => void>();

    function Page(): ReactElement {
      const [isChecked, setIsChecked] = useState(false);

      return (
        <>
          <form
            aria-label="Settings"
            id="settings"
            onReset={(event) => {
              event.stopPropagation();
              setIsChecked(true);
            }}
          />
          <Layer>
            <Checkbox aria-label="Field" checked={isChecked} form="settings" onCheckedChange={handleChange} />
          </Layer>
        </>
      );
    }

    render(<Page />);
    fireEvent.reset(screen.getByRole("form"));
    await waitForAnswer();
    expect(screen.getByRole("checkbox")).toBeChecked();
    fireEvent.reset(screen.getByRole("form"));
    await waitForAnswer();

    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(handleChange).not.toHaveBeenCalled();
  });
});

describe.each(FIELDS)("a reset of a form with $name", (field) => {
  const [first, changed, saved] = field.values;

  /** Draws the form, changes the value and presses Reset. Returns what the app heard of the reset. */
  async function changeAndReset(props: Omit<SettingsProps, "field" | "onChange">): Promise<Array<Array<unknown>>> {
    const user = userEvent.setup();
    const handleChange = vi.fn<(value: string) => void>();

    render(<Settings field={field} onChange={handleChange} {...props} />);
    await field.change(user);
    expect(field.shown()).toBe(changed);
    expect(handleChange.mock.calls).toEqual([[changed]]);

    handleChange.mockClear();
    await user.click(screen.getByRole("button", { name: "Reset" }));
    await waitForAnswer();

    return handleChange.mock.calls;
  }

  test.each(WAYS)("puts a value of its own back to the default, and reports it once%s", async (_, onReset) => {
    await expect(changeAndReset({ isHeld: false, onReset })).resolves.toEqual([[first]]);

    expect(field.shown()).toBe(first);
    expect(sent()).toBe(first);
  });

  test.each(WAYS)("leaves a value that the app holds%s", async (_, onReset) => {
    await expect(changeAndReset({ isHeld: true, onReset })).resolves.toEqual([]);

    expect(field.shown()).toBe(changed);
    expect(sent()).toBe(changed);
  });

  test.each(WAYS)("leaves the value that the app sets in `onReset`%s", async (_, treat) => {
    const heard = changeAndReset({
      isHeld: true,
      onReset: (event, setValue) => {
        treat(event);
        setValue(saved);
      },
    });

    await expect(heard).resolves.toEqual([]);
    expect(field.shown()).toBe(saved);
    expect(sent()).toBe(saved);
  });

  test.each([
    ["the app holds", true],
    ["is its own", false],
  ])("changes nothing when the app prevents it, for a value that %s", async (_, isHeld) => {
    await expect(changeAndReset({ isHeld, onReset: (event) => event.preventDefault() })).resolves.toEqual([]);

    expect(field.shown()).toBe(changed);
    expect(sent()).toBe(changed);
  });

  test("changes nothing when the app prevents it in a listener of its own on the window", async () => {
    listen(window, (event) => {
      event.preventDefault();
    });

    await expect(changeAndReset({ isHeld: false })).resolves.toEqual([]);
    expect(field.shown()).toBe(changed);
  });
});

/** Draws into an element of the page, or into one of a shadow tree on it. */
function addContainer(isInShadowTree: boolean): HTMLElement {
  const host = document.createElement("div");

  document.body.append(host);
  onTestFinished(() => {
    host.remove();
  });

  return isInShadowTree ? host.attachShadow({ mode: "open" }).appendChild(document.createElement("div")) : host;
}

describe.each([
  ["on the page", false],
  ["in a shadow tree", true],
])("a checkbox that the app holds, %s", (_name, isInShadowTree) => {
  const handleChange = vi.fn<(value: string) => void>();

  interface Drawn {
    readonly box: HTMLElement;
    /** Where a reset of the form ends. */
    readonly end: EventTarget;
    readonly form: HTMLFormElement;
  }

  /** Draws the form and turns the box on, from where Radix would turn it off again. */
  function drawTurnedOn(onReset?: SettingsProps["onReset"]): Drawn {
    const container = addContainer(isInShadowTree);
    const page = within(container);

    render(<Settings isHeld field={CHECKBOX} onChange={handleChange} {...(onReset && { onReset })} />, { container });

    const box = page.getByRole("checkbox");

    fireEvent.click(box);
    expect(handleChange.mock.calls).toEqual([["on"]]);
    handleChange.mockClear();

    return { box, end: isInShadowTree ? container.getRootNode() : window, form: page.getByRole("form") };
  }

  function stop(event: { stopPropagation: () => void }): void {
    event.stopPropagation();
  }

  function reset(form: HTMLFormElement): void {
    act(() => {
      form.reset();
    });
  }

  beforeEach(() => {
    handleChange.mockClear();
  });

  test("stays in two resets in a row that the app stops", async () => {
    const { box, form } = drawTurnedOn(stop);

    reset(form);
    reset(form);
    await waitForAnswer();

    expect(box).toBeChecked();
    expect(handleChange).not.toHaveBeenCalled();
  });

  test("stays when a later listener on the form ends the event there", async () => {
    const { box, form } = drawTurnedOn();

    listen(form, (event) => {
      event.stopImmediatePropagation();
    });
    reset(form);
    await waitForAnswer();

    expect(box).toBeChecked();
    expect(handleChange).not.toHaveBeenCalled();
  });

  test("stays when a press elsewhere on the page resets the form", async () => {
    const { box, form } = drawTurnedOn();
    const button = addContainer(false).appendChild(document.createElement("button"));

    button.addEventListener("click", () => {
      form.reset();
    });
    fireEvent.click(button);
    await waitForAnswer();

    expect(box).toBeChecked();
    expect(handleChange).not.toHaveBeenCalled();
  });

  test("stays when the app resets another form on the way", async () => {
    const other = document.createElement("form");

    addContainer(false).append(other);

    const { box, form } = drawTurnedOn(() => {
      other.reset();
    });

    reset(form);
    await waitForAnswer();

    expect(box).toBeChecked();
    expect(handleChange).not.toHaveBeenCalled();
  });

  test.each([
    ["", () => {}],
    [" while its timers stand still", () => vi.useFakeTimers()],
  ])("hears of a press right after a reset that the app stops%s", (_, prepare) => {
    prepare();

    const { box, form } = drawTurnedOn(stop);

    reset(form);
    fireEvent.click(box);

    expect(handleChange.mock.calls).toEqual([[""]]);
  });

  test("hears of a press after a reset that the app stops before the form", async () => {
    const { box, form } = drawTurnedOn();

    listen(document, stop, { capture: true });
    listen(form.getRootNode(), stop, { capture: true });
    reset(form);
    await waitForAnswer();
    fireEvent.click(box);

    expect(handleChange.mock.calls).toEqual([[""]]);
  });

  test("hears of a press that the app makes in its last listener for the reset", async () => {
    const { box, end, form } = drawTurnedOn();

    listen(end, () => {
      box.click();
    });
    reset(form);
    await waitForAnswer();

    expect(handleChange.mock.calls).toEqual([[""]]);
    expect(box).not.toBeChecked();
  });
});

describe.each([
  ["on the page", false],
  ["in a shadow tree", true],
])("a slider that the app holds, %s", (_name, isInShadowTree) => {
  test.each([
    ["right after a reset", false],
    ["that the app sends in `onReset`", true],
  ])("hears of a key %s", (_, isInReset) => {
    const handleChange = vi.fn<(value: string) => void>();
    const container = addContainer(isInShadowTree);
    const page = within(container);

    const pressArrow = (): void => {
      fireEvent.keyDown(page.getByRole("slider"), { key: "ArrowRight" });
    };

    render(
      <Settings
        isHeld
        field={SLIDER}
        onChange={handleChange}
        onReset={() => {
          if (isInReset) {
            pressArrow();
          }
        }}
      />,
      { container },
    );
    act(() => {
      page.getByRole<HTMLFormElement>("form").reset();
    });

    if (!isInReset) {
      pressArrow();
    }

    expect(handleChange.mock.calls).toEqual([["11"]]);
  });
});

test("a checkbox that the app holds stays when a reset ends at the document, as where React draws the whole page", async () => {
  const handleChange = vi.fn<(value: string) => void>();

  render(<Settings isHeld field={CHECKBOX} onChange={handleChange} />);
  fireEvent.click(screen.getByRole("checkbox"));
  handleChange.mockClear();
  listen(document, (event) => {
    event.stopPropagation();
  });
  act(() => {
    screen.getByRole<HTMLFormElement>("form").reset();
  });
  await waitForAnswer();

  expect(CHECKBOX.shown()).toBe("on");
  expect(handleChange).not.toHaveBeenCalled();
});
