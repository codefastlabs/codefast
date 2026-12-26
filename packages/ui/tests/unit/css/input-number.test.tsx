import { render, screen } from "@testing-library/react";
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
});
