import { render, screen } from "@testing-library/react";
import { cloneElement } from "react";

import { Attachment, AttachmentMedia } from "#components/attachment";
import { Button } from "#components/button";
import { InputGroup, InputGroupAddon, InputGroupButton } from "#components/input-group";
import { Spinner } from "#components/spinner";
import { Toggle } from "#components/toggle";
import { addStylesheet } from "#tests/unit/support/stylesheet";

describe("spinner", () => {
  test("carries its slot on the element className styles", () => {
    const { container } = render(<Spinner className="size-6" />);

    expect(container.querySelector('[data-slot="spinner"]')).toHaveClass("size-6");
  });

  describe("in the place of an icon", () => {
    beforeAll(addStylesheet);

    const pair = (
      <>
        <svg />
        <Spinner />
      </>
    );

    test.each([
      ["a default button", <Button key="button">{pair}</Button>, "16px"],
      [
        "a small button",
        <Button key="button" size="sm">
          {pair}
        </Button>,
        "14px",
      ],
      [
        "the smallest button",
        <Button key="button" size="xs">
          {pair}
        </Button>,
        "12px",
      ],
      [
        "the smallest icon button",
        <Button key="button" size="icon-xs">
          {pair}
        </Button>,
        "12px",
      ],
      [
        "a small toggle",
        <Toggle key="toggle" size="sm">
          {pair}
        </Toggle>,
        "14px",
      ],
      [
        "a button in an input",
        <InputGroup key="group">
          <InputGroupAddon>
            <InputGroupButton>{pair}</InputGroupButton>
          </InputGroupAddon>
        </InputGroup>,
        "14px",
      ],
      [
        "a small attachment",
        <Attachment key="attachment" size="xs">
          <AttachmentMedia>{pair}</AttachmentMedia>
        </Attachment>,
        "14px",
      ],
      [
        "an attachment that is a tile",
        <Attachment key="attachment" orientation="vertical">
          <AttachmentMedia>{pair}</AttachmentMedia>
        </Attachment>,
        "24px",
      ],
    ])("is as large as the icon in %s", (_, ui, size) => {
      const { container } = render(ui);
      const widths = [...container.querySelectorAll('svg, [data-slot="spinner"]')].map(
        (element) => getComputedStyle(element).width,
      );

      expect(widths).toEqual([size, size]);
    });

    test("has the size its own class gives it", () => {
      const { container } = render(
        <Button size="xs">
          <Spinner className="size-6" />
        </Button>,
      );

      expect(getComputedStyle(container.querySelector('[data-slot="spinner"]')!).width).toBe("24px");
    });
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
