import { render, screen } from "@testing-library/react";

import { Alert, AlertAction, AlertDescription, AlertTitle } from "#components/alert";
import { addStylesheet } from "#tests/unit/support/stylesheet";

describe("alert", () => {
  beforeAll(addStylesheet);

  test.each([
    ["an icon", <svg key="icon" />, "auto minmax(0px, 1fr) auto"],
    ["no icon", null, "minmax(0px, 1fr) auto"],
  ])("with %s, the text ends where the column of the action starts", (_, icon, columns) => {
    render(
      <Alert>
        {icon}
        <AlertTitle>Your card was declined</AlertTitle>
        <AlertDescription>Your plan stops on Friday.</AlertDescription>
        <p>Nothing is lost.</p>
        <AlertAction>Update payment method</AlertAction>
      </Alert>,
    );

    const alert = screen.getByRole("alert");
    const action = getComputedStyle(screen.getByText("Update payment method"));

    expect(getComputedStyle(alert).gridTemplateColumns).toBe(columns);
    expect(action.position).toBe("static");
    // Lines are counted from the end: the last column is the action's.
    expect(action.gridColumnEnd).toBe("-1");

    for (const text of ["Your card was declined", "Your plan stops on Friday.", "Nothing is lost."]) {
      expect(getComputedStyle(screen.getByText(text)).gridColumnEnd).toBe("-2");
    }
  });

  test("without an action, the text runs to the padding of the alert", () => {
    render(
      <Alert>
        <svg />
        <AlertTitle>Payment received</AlertTitle>
      </Alert>,
    );

    expect(getComputedStyle(screen.getByRole("alert")).gridTemplateColumns).toBe("auto 1fr");
  });
});
