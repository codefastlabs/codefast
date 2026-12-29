import { render, screen, waitFor } from "@testing-library/react";
import type { JSX } from "react";
import { useState } from "react";
import { renderToString } from "react-dom/server";

import { useFieldsetDisabled } from "#hooks/use-fieldset-disabled";

function Part(): JSX.Element {
  const [element, setElement] = useState<HTMLElement | null>(null);

  return <output ref={setElement}>{useFieldsetDisabled(element) ? "out of use" : "in use"}</output>;
}

describe("useFieldsetDisabled", () => {
  test.each<[string, JSX.Element, string]>([
    ["no fieldset", <Part key="part" />, "in use"],
    [
      "a fieldset in use",
      <fieldset key="part">
        <Part />
      </fieldset>,
      "in use",
    ],
    [
      "a disabled fieldset",
      <fieldset key="part" disabled>
        <Part />
      </fieldset>,
      "out of use",
    ],
    [
      "a disabled fieldset further out",
      <fieldset key="part" disabled>
        <fieldset>
          <Part />
        </fieldset>
      </fieldset>,
      "out of use",
    ],
    [
      "the legend of a disabled fieldset",
      <fieldset key="part" disabled>
        <legend>
          <Part />
        </legend>
      </fieldset>,
      "in use",
    ],
    [
      "a second legend, which is none to the browser",
      <fieldset key="part" disabled>
        <legend>Address</legend>
        <legend>
          <Part />
        </legend>
      </fieldset>,
      "out of use",
    ],
  ])("agrees with the browser in %s", (_, page, answer) => {
    render(page);

    expect(screen.getByRole("status")).toHaveTextContent(answer);
  });

  test("follows the fieldset", async () => {
    const renderPage = (disabled: boolean): JSX.Element => (
      <fieldset disabled={disabled}>
        <Part />
      </fieldset>
    );
    const { rerender } = render(renderPage(false));

    rerender(renderPage(true));
    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("out of use");
    });

    rerender(renderPage(false));
    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("in use");
    });
  });

  test("draws a page on a server, where there is no element to ask", () => {
    expect(renderToString(<Part />)).toContain("in use");
  });
});
