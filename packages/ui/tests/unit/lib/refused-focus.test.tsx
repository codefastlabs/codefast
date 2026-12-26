import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";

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

describe("a form that the browser refuses", () => {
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

  test.each(PARTS)("gives the focus to the %s, and the next key works there", async (_, role, answered, part) => {
    const { control, twin } = renderInForm(role, part);

    twin.focus();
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
  ])("tells the twin that it was left once the control %s, for the message of Firefox", (_, act) => {
    const { twin } = renderInForm(
      "checkbox",
      <>
        <Checkbox required />
        <input />
      </>,
    );
    const onBlur = vi.fn();

    twin.focus();
    twin.addEventListener("blur", onBlur);
    act();
    screen.getByRole("checkbox").blur();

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
