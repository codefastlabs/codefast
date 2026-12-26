import { render, screen } from "@testing-library/react";

import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle } from "#components/popover";

describe("Popover", () => {
  test("takes its name from its title and its description from its description", () => {
    render(
      <Popover open>
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>Dimensions</PopoverTitle>
            <PopoverDescription>Set the size of the layer.</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>,
    );

    expect(screen.getByRole("dialog", { name: "Dimensions" })).toHaveAccessibleDescription(
      "Set the size of the layer.",
    );
    expect(screen.getByRole("heading", { name: "Dimensions" })).toHaveAttribute("data-slot", "popover-title");
  });

  test.each([
    ["of their own", { description: "about", title: "size" }],
    ["that are undefined", { description: undefined, title: undefined }],
  ])("is named and described by parts with ids %s", (_, ids) => {
    render(
      <Popover open>
        <PopoverContent>
          <PopoverTitle id={ids.title}>Dimensions</PopoverTitle>
          <PopoverDescription id={ids.description}>Set the size of the layer.</PopoverDescription>
        </PopoverContent>
      </Popover>,
    );

    expect(screen.getByRole("dialog", { name: "Dimensions" })).toHaveAccessibleDescription(
      "Set the size of the layer.",
    );
  });

  test("keeps the name and the description that its own props give it", () => {
    render(
      <>
        <p id="heading">Page size</p>
        <p id="hint">In pixels.</p>
        <Popover open>
          <PopoverContent aria-describedby="hint" aria-labelledby="heading">
            <PopoverTitle id="size">Dimensions</PopoverTitle>
            <PopoverDescription id="about">Set the size of the layer.</PopoverDescription>
          </PopoverContent>
        </Popover>
      </>,
    );

    expect(screen.getByRole("dialog", { name: "Page size" })).toHaveAccessibleDescription(
      "In pixels. Set the size of the layer.",
    );
  });

  test("points to no title and no description once it has none", () => {
    const { rerender } = render(
      <Popover open>
        <PopoverContent>
          <PopoverTitle>Dimensions</PopoverTitle>
          <PopoverDescription>Set the size of the layer.</PopoverDescription>
        </PopoverContent>
      </Popover>,
    );

    rerender(
      <Popover open>
        <PopoverContent aria-label="Size">Nothing to set.</PopoverContent>
      </Popover>,
    );

    const popover = screen.getByRole("dialog", { name: "Size" });

    expect(popover).not.toHaveAttribute("aria-labelledby");
    expect(popover).not.toHaveAttribute("aria-describedby");
  });
});
