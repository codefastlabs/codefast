import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, JSX, ReactElement } from "react";
import { useState } from "react";
import { renderToString } from "react-dom/server";

import { Checkbox } from "#components/checkbox";
import { CheckboxCards, CheckboxCardsItem } from "#components/checkbox-cards";
import { CheckboxGroup, CheckboxGroupItem } from "#components/checkbox-group";
import { RadioCards, RadioCardsItem } from "#components/radio-cards";
import { RadioGroup, RadioGroupItem } from "#components/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#components/select";
import { Switch } from "#components/switch";

/** The parts that give a form their value through a hidden twin, and what Space says of each. */
const PARTS: ReadonlyArray<[string, string, Record<string, string>, ReactElement]> = [
  [
    "Checkbox",
    "checkbox",
    { "aria-checked": "true" },
    <Checkbox key="checkbox" required aria-label="First" name="answer" />,
  ],
  ["Switch", "switch", { "aria-checked": "true" }, <Switch key="switch" required aria-label="First" name="answer" />],
  [
    "CheckboxGroupItem",
    "checkbox",
    { "aria-checked": "true" },
    <CheckboxGroup key="checkbox-group" required name="answer">
      <CheckboxGroupItem aria-label="First" value="first" />
      <CheckboxGroupItem aria-label="Second" value="second" />
    </CheckboxGroup>,
  ],
  [
    "CheckboxCardsItem",
    "checkbox",
    { "aria-checked": "true" },
    <CheckboxCards key="checkbox-cards" required name="answer">
      <CheckboxCardsItem value="first">First</CheckboxCardsItem>
      <CheckboxCardsItem value="second">Second</CheckboxCardsItem>
    </CheckboxCards>,
  ],
  [
    "RadioGroupItem",
    "radio",
    { "aria-checked": "true" },
    <RadioGroup key="radio-group" required name="answer">
      <RadioGroupItem aria-label="First" value="first" />
      <RadioGroupItem aria-label="Second" value="second" />
    </RadioGroup>,
  ],
  [
    "RadioCardsItem",
    "radio",
    { "aria-checked": "true" },
    <RadioCards key="radio-cards" required name="answer">
      <RadioCardsItem value="first">First</RadioCardsItem>
      <RadioCardsItem value="second">Second</RadioCardsItem>
    </RadioCards>,
  ],
  [
    "SelectTrigger",
    "combobox",
    { "aria-expanded": "true" },
    <Select key="select" required name="answer">
      <SelectTrigger aria-label="First">
        <SelectValue placeholder="Pick one" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="first">First</SelectItem>
      </SelectContent>
    </Select>,
  ],
];

/** Those of them whose twin is a box or a radio. */
const BOXES = PARTS.filter(([, role]) => role !== "combobox");

/** Renders a part in a form, and returns the control people see with the twin that the browser focuses. */
function renderInForm(role: string, part: ReactElement): { control: HTMLElement; twin: HTMLElement } {
  const { container } = render(<form>{part}</form>);
  const [control] = screen.getAllByRole(role);
  const twin = container.querySelector<HTMLElement>("input:invalid, select:invalid");

  if (!control || !twin) {
    throw new Error("The part has no control, or none that the form needs.");
  }

  return { control, twin };
}

/** A box of an app that keeps its state, and that gives it another `ref` in each render. */
function HeldCheckbox(): JSX.Element {
  const [isChecked, setIsChecked] = useState(false);

  return (
    <Checkbox
      ref={() => {}}
      checked={isChecked}
      name="answer"
      onCheckedChange={(checked) => {
        setIsChecked(checked === true);
      }}
    />
  );
}

/** Draws a part on a server, gives its last twin the state that a browser remembers, and starts React on the page. */
function renderRestored(
  part: ReactElement,
  formProps: ComponentProps<"form"> = {},
): { form: HTMLFormElement; twin: HTMLInputElement } {
  const page = <form {...formProps}>{part}</form>;
  const container = document.body.appendChild(document.createElement("div"));

  container.innerHTML = renderToString(page);

  const form = container.querySelector("form");
  const twin = [...container.querySelectorAll("input")].at(-1);

  if (!form || !twin) {
    throw new Error("The server draws no form, or no twin for the part.");
  }

  twin.checked = true;
  render(page, { container, hydrate: true });

  return { form, twin };
}

beforeEach(() => {
  // Radix measures the control for its twin and scrolls to the picked option, and jsdom does neither.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      disconnect(): void {}
      observe(): void {}
      unobserve(): void {}
    },
  );
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

describe("a page of the server that the browser restores", () => {
  test.each(BOXES)("sends what the %s shows", (_name, _role, _answered, part) => {
    const { form, twin } = renderRestored(part);

    expect(new FormData(form).getAll("answer")).toEqual([]);
    // Passed over by a browser that restores the page once React has started.
    expect(twin).toHaveAttribute("autocomplete", "off");
  });

  test.each(BOXES)("reports the next change of the %s to the form", async (_name, role, _answered, part) => {
    const onChange = vi.fn();
    const { form } = renderRestored(part, { onChange });

    await userEvent.click(screen.getAllByRole(role).at(-1)!);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(new FormData(form).getAll("answer")).toHaveLength(1);
  });
});

describe("a box that gets another `ref` in each render", () => {
  test.each<[string, (part: ReactElement, formProps: ComponentProps<"form">) => HTMLFormElement]>([
    ["a server drew and the browser restored", (part, formProps) => renderRestored(part, formProps).form],
    [
      "React drew",
      (part, formProps) => {
        render(
          <form {...formProps} aria-label="Answers">
            {part}
          </form>,
        );

        return screen.getByRole<HTMLFormElement>("form");
      },
    ],
  ])("reports each change on a page that %s", async (_name, renderForm) => {
    const onChange = vi.fn();
    const form = renderForm(<HeldCheckbox />, { onChange });

    await userEvent.click(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(new FormData(form).getAll("answer")).toEqual(["on"]);

    await userEvent.click(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(new FormData(form).getAll("answer")).toEqual([]);
  });
});

describe("a form that hears of a radio", () => {
  const handleChange = vi.fn<(answer: FormDataEntryValue | null) => void>();

  function Form({ children }: { readonly children: ReactElement }): JSX.Element {
    return (
      <form
        onChange={({ currentTarget }) => {
          handleChange(new FormData(currentTarget).get("answer"));
        }}
      >
        {children}
      </form>
    );
  }

  beforeEach(() => {
    handleChange.mockClear();
  });

  test.each(PARTS.filter(([, role]) => role === "radio"))(
    "of the %s once, with its value",
    async (_, role, __, part) => {
      const user = userEvent.setup();

      render(<Form>{part}</Form>);

      for (const radio of screen.getAllByRole(role)) {
        await user.click(radio);
      }

      expect(handleChange.mock.calls).toStrictEqual([["first"], ["second"]]);
    },
  );

  test("also when it loses its mark to no other", () => {
    const draw = (value: string | null): JSX.Element => (
      <Form>
        <RadioGroup name="answer" value={value}>
          <RadioGroupItem aria-label="First" value="first" />
          <RadioGroupItem aria-label="Second" value="second" />
        </RadioGroup>
      </Form>
    );
    const { rerender } = render(draw("first"));

    rerender(draw(null));

    expect(handleChange.mock.calls).toStrictEqual([[null]]);
  });
});

describe("a form that the browser refuses", () => {
  test.each(PARTS)("gives the focus to the %s, and the next key works there", async (_, role, answered, part) => {
    const { control, twin } = renderInForm(role, part);

    act(() => {
      twin.focus();
    });
    expect(control).toHaveFocus();

    await userEvent.keyboard(" ");

    for (const [attribute, value] of Object.entries(answered)) {
      expect(control).toHaveAttribute(attribute, value);
    }
  });

  test("points the browser's message at the control, wherever the row left the twin", () => {
    const { control, twin } = renderInForm("switch", <Switch required aria-label="First" name="answer" />);

    control.getBoundingClientRect = () => new DOMRect(400, 20, 32, 18);
    twin.getBoundingClientRect = () => new DOMRect(0, 0, 32, 18);
    twin.focus();

    // The middle of the control's lower edge.
    expect(twin.style.translate).toBe("400px 20px");
  });

  test.each([
    [
      "is left",
      () => {
        screen.getByRole("textbox").focus();
      },
    ],
    [
      "is answered",
      () => {
        screen.getByRole("checkbox").click();
      },
    ],
  ])("tells the twin that it was left once the control %s, for the message of Firefox", (_, leave) => {
    const { twin } = renderInForm(
      "checkbox",
      <>
        <Checkbox required />
        <input />
      </>,
    );
    const onBlur = vi.fn();

    act(() => {
      twin.focus();
      twin.addEventListener("blur", onBlur);
      leave();
      screen.getByRole("checkbox").blur();
    });

    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  test("gives the caller the control too", () => {
    const ref = vi.fn();

    render(<Checkbox ref={ref} />);

    expect(ref.mock.calls).toEqual([[screen.getByRole("checkbox")]]);
  });

  test.each<[string, string, Partial<HTMLElement>]>([
    ["a field of the app", "input", {}],
    ["a focus guard", "span", { ariaHidden: "true", tabIndex: 0 }],
  ])("leaves the focus on %s beside the control", (_, tag, props) => {
    render(<Checkbox />);

    const beside = Object.assign(document.createElement(tag), props);

    screen.getByRole("checkbox").after(beside);
    beside.focus();

    expect(beside).toHaveFocus();
  });
});
