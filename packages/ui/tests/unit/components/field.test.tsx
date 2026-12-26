import { render, screen } from "@testing-library/react";

import { FieldError } from "#components/field";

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
