import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import {
  InputNumber,
  InputNumberDecrement,
  InputNumberField,
  InputNumberIncrement,
  InputNumberStepper,
} from "#components/input-number";
import { addStylesheet } from "#tests/unit/support/stylesheet";

/** Reads what the compiled stylesheet gives the field and each part in it, by the slot. */
function stylesOf(parts: ReactNode): Readonly<Record<string, CSSStyleDeclaration>> {
  const { container } = render(
    // Not the radius that the field has by itself.
    <InputNumber className="rounded-xl" defaultValue={1}>
      {parts}
    </InputNumber>,
  );

  return Object.fromEntries(
    [...container.querySelectorAll("[data-slot]")].map((element) => [
      element.getAttribute("data-slot"),
      getComputedStyle(element),
    ]),
  );
}

/** The four corners, clockwise from the top left one. */
const CORNERS = [
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "borderBottomRightRadius",
  "borderBottomLeftRadius",
] as const;

describe("an input number", () => {
  beforeAll(addStylesheet);

  test.each([
    ["Increment", "bottom"],
    ["Decrement", "top"],
  ] as const)("takes a press on %s of the stepper over 24px, from the other button outward", (name, innerEdge) => {
    const styles = stylesOf(
      <>
        <InputNumberField aria-label="Seats" />
        <InputNumberStepper />
      </>,
    );
    const area = getComputedStyle(screen.getByRole("button", { name }).querySelector("span")!);

    expect([area.position, area.height, area[innerEdge]]).toStrictEqual(["absolute", "24px", "-1px"]);
    // Both areas stick out of the field, which would cut them off.
    expect(styles["input-number"]?.overflow).toBe("visible");
  });

  test.each([
    [
      "a stepper",
      <>
        <InputNumberField key="field" aria-label="Seats" />
        <InputNumberStepper key="stepper" />
      </>,
      ["input-number-field", "input-number-increment", "input-number-decrement", "input-number-field"],
    ],
    [
      "a button on each side",
      <>
        <InputNumberDecrement key="decrement" />
        <InputNumberField key="field" aria-label="Seats" />
        <InputNumberIncrement key="increment" />
      </>,
      ["input-number-decrement", "input-number-increment", "input-number-increment", "input-number-decrement"],
    ],
  ] satisfies Array<[string, ReactNode, Array<string>]>)(
    "gives the part in each corner its own radius with %s",
    (_, parts, slots) => {
      const styles = stylesOf(parts);
      const radii = CORNERS.map((corner) => styles["input-number"]?.[corner]);

      expect(radii).not.toContain("0px");
      expect(slots.map((slot, index) => styles[slot]?.[CORNERS[index] ?? "borderRadius"])).toStrictEqual(radii);
    },
  );

  test.each([
    ["a stepper", <InputNumberStepper key="stepper" />],
    ["a button of its own", <InputNumberIncrement key="increment" />],
  ] satisfies Array<[string, ReactNode]>)(
    "fades the button of %s at its bound, which keeps the focus and answers the mouse with nothing",
    async (_, part) => {
      const user = userEvent.setup();

      render(
        <InputNumber defaultValue={1} max={2}>
          <InputNumberField aria-label="Seats" />
          {part}
        </InputNumber>,
      );

      const button = screen.getByRole("button", { name: "Increment" });

      expect(getComputedStyle(button).opacity).not.toBe("0.5");
      expect(button.className).toContain("hover:");

      button.focus();
      await user.keyboard("{Enter}");

      expect(button).toHaveFocus();
      expect(button).toHaveAttribute("aria-disabled", "true");
      expect(getComputedStyle(button).opacity).toBe("0.5");
      expect(button.className).not.toContain("hover:");
    },
  );
});
