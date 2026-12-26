import { render, screen } from "@testing-library/react";
import { cloneElement } from "react";

import { Button } from "#components/button";
import { Spinner } from "#components/spinner";
import { addStylesheet } from "#tests/unit/support/stylesheet";

describe("spinner", () => {
  test("carries its slot on the element className styles", () => {
    const { container } = render(<Spinner className="size-6" />);

    expect(container.querySelector('[data-slot="spinner"]')).toHaveClass("size-6");
  });

  describe("over other content", () => {
    beforeAll(addStylesheet);

    test.each([
      ["a button", <Button key="button" />],
      ["a column", <div key="column" className="flex flex-col gap-4" />],
    ])("lays an icon and a text out as %s around them does", (_, parent) => {
      const { container } = render(
        cloneElement(
          parent,
          {},
          <Spinner>
            <svg />
            Save changes
          </Spinner>,
        ),
      );
      const { flexDirection, gap } = getComputedStyle(container.children[0]!);

      expect(gap).toMatch(/px$/);
      expect(getComputedStyle(container.children[0]!.children[0]!)).toMatchObject({
        display: "flex",
        flexDirection,
        gap,
      });
    });

    test("stays a part of the sentence in a paragraph", () => {
      render(
        <p>
          The file is <Spinner>being saved</Spinner> for now.
        </p>,
      );

      expect(getComputedStyle(screen.getByText(/The file is/).children[0]!).display).toBe("inline");
    });

    test("says what it covers once", () => {
      render(
        <Button>
          <Spinner>Save changes</Spinner>
        </Button>,
      );

      expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();
    });
  });
});
