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
