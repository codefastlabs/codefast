import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";

import { Checkbox } from "#components/checkbox";
import { CheckboxCards, CheckboxCardsItem } from "#components/checkbox-cards";
import { CheckboxGroup, CheckboxGroupItem } from "#components/checkbox-group";
import { RadioCards, RadioCardsItem } from "#components/radio-cards";
import { RadioGroup, RadioGroupItem } from "#components/radio-group";
import { Switch } from "#components/switch";
import { addStylesheet } from "#tests/unit/support/stylesheet";

/** The parts that Radix draws as a button with a hidden input after it. */
const PARTS: ReadonlyArray<[string, string, ReactElement]> = [
  ["Checkbox", "checkbox", <Checkbox key="checkbox" required aria-label="First" />],
  ["Switch", "switch", <Switch key="switch" required aria-label="First" />],
  [
    "CheckboxGroupItem",
    "checkbox",
    <CheckboxGroup key="checkbox-group" required>
      <CheckboxGroupItem aria-label="First" value="first" />
      <CheckboxGroupItem aria-label="Second" value="second" />
    </CheckboxGroup>,
  ],
  [
    "CheckboxCardsItem",
    "checkbox",
    <CheckboxCards key="checkbox-cards" required>
      <CheckboxCardsItem value="first">First</CheckboxCardsItem>
      <CheckboxCardsItem value="second">Second</CheckboxCardsItem>
    </CheckboxCards>,
  ],
  [
    "RadioGroupItem",
    "radio",
    <RadioGroup key="radio-group" required>
      <RadioGroupItem aria-label="First" value="first" />
      <RadioGroupItem aria-label="Second" value="second" />
    </RadioGroup>,
  ],
  [
    "RadioCardsItem",
    "radio",
    <RadioCards key="radio-cards" required>
      <RadioCardsItem value="first">First</RadioCardsItem>
      <RadioCardsItem value="second">Second</RadioCardsItem>
    </RadioCards>,
  ],
];

/** What shows that an item holds the focus: its ring, and the border of the card around it, if there is one. */
interface FocusLook {
  border: string | undefined;
  ring: string | undefined;
}

function focusLookOf(item: Element): FocusLook {
  const { outlineColor, outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(item);
  const card = item.closest("label");

  return {
    border: card ? getComputedStyle(card).borderColor : undefined,
    ring: outlineStyle === "none" ? undefined : [outlineWidth, outlineStyle, outlineColor, outlineOffset].join(" "),
  };
}

describe("a form that the browser refuses", () => {
  beforeAll(addStylesheet);

  beforeEach(() => {
    // Radix measures the button for its hidden input, and jsdom has no observer.
    vi.stubGlobal(
      "ResizeObserver",
      class {
        disconnect(): void {}
        observe(): void {}
        unobserve(): void {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test.each(PARTS)("rings the %s whose hidden input takes the focus, and no other", (_, role, part) => {
    const { container } = render(<form>{part}</form>);
    const [first, ...others] = screen.getAllByRole(role);
    const input = container.querySelector<HTMLInputElement>("input:invalid");

    if (first === undefined) {
      throw new Error("The part has no item.");
    }

    const [atRest, ...othersAtRest] = [first, ...others].map(focusLookOf);

    first.focus();

    const focused = focusLookOf(first);

    expect(focused.ring).not.toBe(atRest?.ring);

    input?.focus();

    expect(input).toHaveFocus();
    expect(focusLookOf(first)).toStrictEqual(focused);
    expect(others.map(focusLookOf)).toStrictEqual(othersAtRest);
  });

  test("leaves a Checkbox alone when the focus is in a field of the app beside it", () => {
    render(
      <>
        <Checkbox />
        <input />
      </>,
    );

    screen.getByRole("textbox").focus();

    expect(focusLookOf(screen.getByRole("checkbox")).ring).toBeUndefined();
  });
});
