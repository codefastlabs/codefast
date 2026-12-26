import { render } from "@testing-library/react";
import type { ReactElement } from "react";

import { Button } from "#components/button";
import { Checkbox } from "#components/checkbox";
import { CheckboxCards, CheckboxCardsItem } from "#components/checkbox-cards";
import { CheckboxGroup, CheckboxGroupItem } from "#components/checkbox-group";
import { Field } from "#components/field";
import { RadioCards, RadioCardsItem } from "#components/radio-cards";
import { addStylesheet } from "#tests/unit/support/stylesheet";

/** Each control that has a box, by the slot of the box. */
const CONTROLS: Readonly<Record<string, (disabled: boolean) => ReactElement>> = {
  checkbox: (disabled) => <Checkbox disabled={disabled} />,
  "checkbox-card-item": (disabled) => (
    <CheckboxCards>
      <CheckboxCardsItem disabled={disabled} value="a">
        A
      </CheckboxCardsItem>
    </CheckboxCards>
  ),
  "checkbox-group-item": (disabled) => (
    <CheckboxGroup>
      <CheckboxGroupItem disabled={disabled} value="a" />
    </CheckboxGroup>
  ),
  "radio-card-item": (disabled) => (
    <RadioCards>
      <RadioCardsItem disabled={disabled} value="a">
        A
      </RadioCardsItem>
    </RadioCards>
  ),
};

/** How strong an element is drawn, with everything around it counted. */
function strengthOf(element: Element | null): number {
  return element === null ? 1 : Number(getComputedStyle(element).opacity || 1) * strengthOf(element.parentElement);
}

describe("the box of a control", () => {
  beforeAll(addStylesheet);

  test.each(Object.entries(CONTROLS))("%s keeps its strength beside a disabled button in a field", (slot, draw) => {
    const { container } = render(
      <Field>
        {draw(false)}
        <Button disabled>Save</Button>
      </Field>,
    );

    expect(strengthOf(container.querySelector(`[data-slot="${slot}"]`))).toBe(1);
  });

  test.each(Object.entries(CONTROLS))("%s fades once when it is disabled itself", (slot, draw) => {
    const { container } = render(<Field>{draw(true)}</Field>);

    expect(strengthOf(container.querySelector(`[data-slot="${slot}"]`))).toBe(0.5);
  });
});
