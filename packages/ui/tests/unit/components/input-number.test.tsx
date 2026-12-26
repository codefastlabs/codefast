import { render, screen } from "@testing-library/react";
import { createRef } from "react";

import type { InputNumberProps } from "#components/input-number";
import { InputNumber, InputNumberField, InputNumberStepper } from "#components/input-number";

describe("input-number", () => {
  test("names the stepper buttons in English by default", () => {
    render(
      <InputNumber defaultValue={1}>
        <InputNumberField aria-label="Quantity" />
        <InputNumberStepper />
      </InputNumber>,
    );

    expect(screen.getByRole("button", { name: "Increment" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Decrement" })).toBeInTheDocument();
  });

  test("takes the stepper buttons' names from incrementLabel and decrementLabel", () => {
    render(
      <InputNumber decrementLabel="Giảm" defaultValue={1} incrementLabel="Tăng">
        <InputNumberField aria-label="Số lượng" />
        <InputNumberStepper />
      </InputNumber>,
    );

    expect(screen.getByRole("button", { name: "Tăng" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Giảm" })).toBeInTheDocument();
  });

  test("gives its description and its error to the field, which may bring its own", () => {
    const { rerender } = render(
      <InputNumber aria-describedby="help" aria-invalid>
        <InputNumberField aria-label="Weight" />
      </InputNumber>,
    );

    expect(screen.getByRole("spinbutton")).toHaveAttribute("aria-describedby", "help");
    expect(screen.getByRole("spinbutton")).toBeInvalid();

    rerender(
      <InputNumber aria-describedby="help" aria-invalid>
        <InputNumberField aria-describedby="hint" aria-invalid={false} aria-label="Weight" />
      </InputNumber>,
    );

    expect(screen.getByRole("spinbutton")).toHaveAttribute("aria-describedby", "hint");
    expect(screen.getByRole("spinbutton")).not.toBeInvalid();
  });

  test("gives the props of a `div` to the element around the field", () => {
    const frame = createRef<HTMLDivElement>();

    render(
      <InputNumber ref={frame} dir="ltr" id="weight" style={{ maxWidth: 200 }}>
        <InputNumberField aria-label="Weight" />
      </InputNumber>,
    );

    expect(frame.current).toContainElement(screen.getByRole("spinbutton"));
    expect(frame.current).toHaveAttribute("dir", "ltr");
    expect(frame.current).toHaveStyle({ maxWidth: "200px" });
    // The id names the field, which a `Label` points at.
    expect(screen.getByRole("spinbutton")).toHaveAttribute("id", "weight");
  });

  test.each([
    ["the prefix", { prefix: "$" }, "$"],
    ["the suffix", { suffix: "kg" }, "kg"],
    ["the spinner", { loading: true, spinner: "Loading" }, "Loading"],
  ] satisfies Array<[string, InputNumberProps, string]>)("keeps %s off the border", (_, props, text) => {
    render(
      <InputNumber {...props}>
        <InputNumberField aria-label="Weight" />
      </InputNumber>,
    );

    expect(screen.getByText(text)).toHaveClass("first:ps-2.5", "last:pe-2.5");
  });

  test.each([
    ["a prefix", { prefix: false }],
    ["a suffix", { suffix: "" }],
    ["a spinner", { loading: true, spinner: false }],
  ] satisfies Array<[string, InputNumberProps]>)("adds no element for %s that renders nothing", (_, props) => {
    const { container } = render(
      <InputNumber {...props}>
        <InputNumberField aria-label="Weight" />
      </InputNumber>,
    );

    expect(container.querySelector('[data-slot="input-number-affix"]')).not.toBeInTheDocument();
  });
});
