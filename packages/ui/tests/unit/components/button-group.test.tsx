import { render, screen } from "@testing-library/react";

import { ButtonGroup, ButtonGroupText } from "#components/button-group";
import { Input } from "#components/input";
import { addStylesheet } from "#tests/unit/support/stylesheet";

/** The corners of a part, start before end and top before bottom. */
function cornersOf(part: HTMLElement): Array<string> {
  const { borderEndEndRadius, borderEndStartRadius, borderStartEndRadius, borderStartStartRadius } =
    getComputedStyle(part);

  return [borderStartStartRadius, borderStartEndRadius, borderEndStartRadius, borderEndEndRadius];
}

describe("button-group", () => {
  beforeAll(addStylesheet);

  test("squares the corners where a control and the text after it meet", () => {
    render(
      <ButtonGroup>
        <Input aria-label="Weight" />
        <ButtonGroupText>kg</ButtonGroupText>
      </ButtonGroup>,
    );

    const [, topEnd, , bottomEnd] = cornersOf(screen.getByRole("textbox"));
    const [topStart, textTopEnd, bottomStart, textBottomEnd] = cornersOf(screen.getByText("kg"));

    expect([topEnd, bottomEnd, topStart, bottomStart]).toEqual(["0px", "0px", "0px", "0px"]);
    expect([textTopEnd, textBottomEnd]).toEqual(["8px", "8px"]);
  });

  test("carries the slot of its text on a child of its own", () => {
    render(
      <ButtonGroup>
        <ButtonGroupText asChild>
          <label htmlFor="site">https://</label>
        </ButtonGroupText>
        <Input id="site" />
      </ButtonGroup>,
    );

    expect(screen.getByText("https://")).toHaveAttribute("data-slot", "button-group-text");
  });
});
