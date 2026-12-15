import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { JSX } from "react";

import { ToggleGroup, ToggleGroupItem } from "#components/toggle-group";

interface FilterProps {
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
}

function SingleFilter({ defaultValue = "all", onValueChange }: FilterProps): JSX.Element {
  return (
    <>
      <button type="button">Before</button>
      <ToggleGroup aria-label="Filter" defaultValue={defaultValue} type="single" onValueChange={onValueChange}>
        <ToggleGroupItem value="all">All</ToggleGroupItem>
        <ToggleGroupItem value="interface">Interface</ToggleGroupItem>
        <ToggleGroupItem disabled value="tooling">
          Tooling
        </ToggleGroupItem>
        <ToggleGroupItem value="runtime">Runtime</ToggleGroupItem>
      </ToggleGroup>
    </>
  );
}

describe("toggle-group", () => {
  describe('type="single"', () => {
    test("renders a radio group whose items are radios", () => {
      render(<SingleFilter />);

      expect(screen.getByRole("radiogroup", { name: "Filter" })).toBeInTheDocument();
      expect(screen.getAllByRole("radio")).toHaveLength(4);
      expect(screen.getByRole("radio", { name: "All" })).toHaveAttribute("aria-checked", "true");
    });

    test("Tab lands on the checked item", async () => {
      const user = userEvent.setup();

      render(<SingleFilter defaultValue="interface" />);
      await user.click(screen.getByRole("button", { name: "Before" }));
      await user.tab();

      expect(screen.getByRole("radio", { name: "Interface" })).toHaveFocus();
    });

    test("an arrow key moves focus and checks the focused item", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      render(<SingleFilter onValueChange={onValueChange} />);
      await user.click(screen.getByRole("button", { name: "Before" }));
      await user.tab();
      await user.keyboard("{ArrowRight}");

      const interfaceItem = screen.getByRole("radio", { name: "Interface" });

      expect(interfaceItem).toHaveFocus();
      expect(interfaceItem).toHaveAttribute("aria-checked", "true");
      expect(screen.getByRole("radio", { name: "All" })).toHaveAttribute("aria-checked", "false");
      expect(onValueChange).toHaveBeenLastCalledWith("interface");
    });

    test("arrow keys skip a disabled item and check the next one, in either direction", async () => {
      const user = userEvent.setup();

      render(<SingleFilter defaultValue="interface" />);
      await user.click(screen.getByRole("button", { name: "Before" }));
      await user.tab();
      await user.keyboard("{ArrowRight}");

      expect(screen.getByRole("radio", { name: "Runtime" })).toHaveAttribute("aria-checked", "true");

      await user.keyboard("{ArrowLeft}");

      expect(screen.getByRole("radio", { name: "Interface" })).toHaveAttribute("aria-checked", "true");
    });

    test("only the checked item is the tab stop after an arrow key checks it", async () => {
      const user = userEvent.setup();

      render(<SingleFilter />);
      await user.click(screen.getByRole("button", { name: "Before" }));
      await user.tab();
      await user.keyboard("{ArrowRight}");

      const tabStops = screen.getAllByRole("radio").filter((item) => item.tabIndex === 0);

      expect(tabStops).toEqual([screen.getByRole("radio", { name: "Interface" })]);
    });

    test("focus that no arrow key moved does not check the item", async () => {
      const user = userEvent.setup();

      render(<SingleFilter defaultValue="" />);
      await user.keyboard("{ArrowRight}");
      await user.click(screen.getByRole("button", { name: "Before" }));
      await user.tab();

      const all = screen.getByRole("radio", { name: "All" });

      expect(all).toHaveFocus();
      expect(all).toHaveAttribute("aria-checked", "false");
    });

    test("Space on the checked item keeps today's toggle-off behaviour", async () => {
      const user = userEvent.setup();

      render(<SingleFilter />);
      await user.click(screen.getByRole("button", { name: "Before" }));
      await user.tab();
      await user.keyboard(" ");

      expect(screen.getByRole("radio", { name: "All" })).toHaveAttribute("aria-checked", "false");
    });
  });

  describe('type="multiple"', () => {
    test("an arrow key moves focus without pressing the item", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();

      render(
        <ToggleGroup aria-label="Format" defaultValue={["bold"]} type="multiple" onValueChange={onValueChange}>
          <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
          <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
        </ToggleGroup>,
      );
      await user.tab();
      await user.keyboard("{ArrowRight}");

      const italic = screen.getByRole("button", { name: "Italic" });

      expect(italic).toHaveFocus();
      expect(italic).toHaveAttribute("aria-pressed", "false");
      expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  test("composes a consumer's onKeyDown and onFocus with its own handlers", async () => {
    const user = userEvent.setup();
    const onKeyDown = vi.fn();
    const onFocus = vi.fn();

    render(
      <ToggleGroup aria-label="Filter" defaultValue="all" type="single" onKeyDown={onKeyDown}>
        <ToggleGroupItem value="all">All</ToggleGroupItem>
        <ToggleGroupItem value="interface" onFocus={onFocus}>
          Interface
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    await user.tab();
    await user.keyboard("{ArrowRight}");

    expect(onKeyDown).toHaveBeenCalled();
    expect(onFocus).toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: "Interface" })).toHaveAttribute("aria-checked", "true");
  });
});
