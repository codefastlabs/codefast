import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { JSX } from "react";
import { createRef } from "react";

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

    test.each([
      ["{End}", "Runtime"],
      ["{PageDown}", "Runtime"],
      ["{Home}", "All"],
      ["{PageUp}", "All"],
    ])("%s moves focus to the end it names and checks that item", async (key, name) => {
      const user = userEvent.setup();

      render(<SingleFilter defaultValue="interface" />);
      await user.click(screen.getByRole("button", { name: "Before" }));
      await user.tab();
      await user.keyboard(key);

      const item = screen.getByRole("radio", { name });

      expect(item).toHaveFocus();
      expect(item).toHaveAttribute("aria-checked", "true");
      expect(screen.getAllByRole("radio").filter((radio) => radio.tabIndex === 0)).toEqual([item]);
    });

    test("Tab returns to the item End checked", async () => {
      const user = userEvent.setup();

      render(<SingleFilter defaultValue="interface" />);
      await user.click(screen.getByRole("button", { name: "Before" }));
      await user.tab();
      await user.keyboard("{End}");
      await user.tab({ shift: true });
      await user.tab();

      expect(screen.getByRole("radio", { name: "Runtime" })).toHaveFocus();
    });

    test("only the checked item is a tab stop from the first render", () => {
      render(<SingleFilter defaultValue="interface" />);

      expect(screen.getAllByRole("radio").map((item) => item.tabIndex)).toEqual([-1, 0, -1, -1]);
    });

    test("the tab stop follows a value the owner changes", () => {
      const { rerender } = render(
        <ToggleGroup aria-label="Filter" type="single" value="all">
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="interface">Interface</ToggleGroupItem>
        </ToggleGroup>,
      );

      rerender(
        <ToggleGroup aria-label="Filter" type="single" value="interface">
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="interface">Interface</ToggleGroupItem>
        </ToggleGroup>,
      );

      expect(screen.getAllByRole("radio").map((item) => item.tabIndex)).toEqual([-1, 0]);
    });

    test("with nothing checked, Tab lands on the first item", async () => {
      const user = userEvent.setup();

      render(<SingleFilter defaultValue="" />);
      await user.click(screen.getByRole("button", { name: "Before" }));
      await user.tab();

      expect(screen.getByRole("radio", { name: "All" })).toHaveFocus();
    });

    test("keys pressed before their focus moves run still check where focus ends", () => {
      vi.useFakeTimers();

      try {
        render(<SingleFilter defaultValue="interface" />);

        const interfaceItem = screen.getByRole("radio", { name: "Interface" });

        act(() => {
          interfaceItem.focus();
        });
        // Both keys arrive before either roving-focus move runs, as when the main thread is busy.
        fireEvent.keyDown(interfaceItem, { key: "ArrowRight" });
        fireEvent.keyDown(interfaceItem, { key: "Home" });
        act(() => {
          vi.runAllTimers();
        });

        const all = screen.getByRole("radio", { name: "All" });

        expect(all).toHaveFocus();
        expect(all).toHaveAttribute("aria-checked", "true");
        expect(screen.getAllByRole("radio").filter((item) => item.tabIndex === 0)).toEqual([all]);
      } finally {
        vi.useRealTimers();
      }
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

  test("keeps the spacing between items beside a consumer's style", () => {
    render(
      <ToggleGroup aria-label="Format" spacing={3} style={{ color: "red" }} type="multiple">
        <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
      </ToggleGroup>,
    );

    const { style } = screen.getByRole("toolbar", { name: "Format" });

    expect(style.color).toBe("red");
    expect(style.getPropertyValue("--gap")).toBe("3");
  });

  describe("orientation", () => {
    test("one the caller sets is announced and limits the arrow keys to its axis", async () => {
      const user = userEvent.setup();

      render(
        <ToggleGroup aria-label="Align" orientation="vertical" type="multiple">
          <ToggleGroupItem value="top">Top</ToggleGroupItem>
          <ToggleGroupItem value="bottom">Bottom</ToggleGroupItem>
        </ToggleGroup>,
      );

      expect(screen.getByRole("toolbar", { name: "Align" })).toHaveAttribute("aria-orientation", "vertical");

      await user.tab();
      await user.keyboard("{ArrowRight}");
      expect(screen.getByRole("button", { name: "Top" })).toHaveFocus();

      await user.keyboard("{ArrowDown}");
      expect(screen.getByRole("button", { name: "Bottom" })).toHaveFocus();
    });

    test("none set keeps every arrow moving focus", async () => {
      const user = userEvent.setup();

      render(<SingleFilter />);
      await user.click(screen.getByRole("button", { name: "Before" }));
      await user.tab();
      await user.keyboard("{ArrowDown}");

      expect(screen.getByRole("radiogroup")).not.toHaveAttribute("aria-orientation");
      expect(screen.getByRole("radio", { name: "Interface" })).toHaveFocus();
    });
  });

  test.each(["single", "multiple"] as const)("a %s group is no Tab stop in a disabled fieldset", async (type) => {
    const ref = createRef<HTMLDivElement>();
    const renderPage = (disabled: boolean): JSX.Element => (
      <fieldset disabled={disabled}>
        <ToggleGroup ref={ref} aria-label="Filter" type={type}>
          <ToggleGroupItem value="all">All</ToggleGroupItem>
        </ToggleGroup>
      </fieldset>
    );
    const { rerender } = render(renderPage(true));

    // The browser asks for no more than this, where a simulated Tab passes over all that is in the fieldset.
    expect(ref.current?.tabIndex).toBe(-1);

    rerender(renderPage(false));
    await userEvent.tab();
    expect(screen.getByText("All")).toHaveFocus();
  });
});
