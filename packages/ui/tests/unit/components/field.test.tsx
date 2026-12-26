import { render, screen } from "@testing-library/react";

import { Checkbox } from "#components/checkbox";
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel, FieldTitle } from "#components/field";

describe("field", () => {
  test.each([
    ["no name", {}, null],
    ["an aria-label", { "aria-label": "Stay" }, "group"],
    ["an aria-labelledby", { "aria-labelledby": "stay" }, "group"],
    ["a role of its own", { role: "radiogroup" }, "radiogroup"],
  ])("with %s has the role that goes with it", (_, props, role) => {
    render(<Field data-testid="field" {...props} />);

    expect(screen.getByTestId("field").getAttribute("role")).toBe(role);
  });

  // Chrome takes no text from a group in a label, which this environment does.
  test("puts no group between a label and the control in its card", () => {
    render(
      <FieldLabel>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldTitle>Email me</FieldTitle>
            <FieldDescription>Once a week.</FieldDescription>
          </FieldContent>
          <Checkbox />
        </Field>
      </FieldLabel>,
    );

    expect(screen.getByRole("checkbox")).toHaveAccessibleName("Email me Once a week.");
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });
});

describe("field-error", () => {
  test.each([
    ["undefined", [undefined, { message: "Enter an email" }]],
    ["one without a message", [{}, { message: "Enter an email" }]],
    ["one with an empty message", [{ message: "Enter an email" }, { message: "" }]],
    ["the same one", [{ message: "Enter an email" }, { message: "Enter an email" }]],
  ])("shows one message with no list next to %s", (_, errors) => {
    render(<FieldError errors={errors} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Enter an email");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  test("lists the messages it has, each once", () => {
    render(
      <FieldError
        errors={[undefined, { message: "Too short" }, {}, { message: "No digit" }, { message: "Too short" }]}
      />,
    );

    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Too short", "No digit"]);
  });

  test.each([
    ["no errors", []],
    ["errors without a message", [undefined, {}, { message: "" }]],
  ])("renders nothing for %s", (_, errors) => {
    render(<FieldError errors={errors} />);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
