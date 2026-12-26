import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";

import { Checkbox } from "#components/checkbox";
import { Command, CommandInput } from "#components/command";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "#components/input-group";
import { InputPassword } from "#components/input-password";
import { InputSearch } from "#components/input-search";
import { Label } from "#components/label";
import { NativeSelect } from "#components/native-select";
import { Popover, PopoverContent, PopoverTrigger } from "#components/popover";
import { addStylesheet } from "#tests/unit/support/stylesheet";

/** Groups whose control works, with something else in them turned off. */
const WORKING: Readonly<Record<string, ReactElement>> = {
  "a button beside the control": (
    <InputGroup>
      <InputGroupInput />
      <InputGroupButton disabled>Send</InputGroupButton>
    </InputGroup>
  ),
  "a button in an addon": (
    <InputGroup>
      <InputGroupTextarea />
      <InputGroupAddon align="block-end">
        <InputGroupButton disabled>Send</InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  ),
  "a checkbox in an addon": (
    <InputGroup>
      <InputGroupTextarea />
      <InputGroupAddon align="block-end">
        <Checkbox disabled />
      </InputGroupAddon>
    </InputGroup>
  ),
  "a select in an addon": (
    <InputGroup>
      <InputGroupAddon>
        <NativeSelect disabled />
      </InputGroupAddon>
      <InputGroupInput />
    </InputGroup>
  ),
  "the clear button of a read-only InputSearch": <InputSearch defaultValue="radix" readOnly />,
};

/** Groups whose control is turned off. */
const DISABLED: Readonly<Record<string, ReactElement>> = {
  CommandInput: (
    <Command>
      <CommandInput disabled />
    </Command>
  ),
  InputGroupTextarea: (
    <InputGroup>
      <InputGroupTextarea disabled />
    </InputGroup>
  ),
  InputPassword: <InputPassword disabled />,
  InputSearch: <InputSearch disabled />,
  "an input in a disabled fieldset": (
    <fieldset disabled>
      <InputGroup data-testid="group">
        <InputGroupInput />
      </InputGroup>
    </fieldset>
  ),
};

/** Draws one group, and reads its background by the compiled stylesheet. */
function backgroundOf(ui: ReactElement): string | undefined {
  const { container, unmount } = render(ui);
  const [background] = [...container.querySelectorAll('div[role="group"]')].map(
    (group) => getComputedStyle(group).backgroundColor,
  );

  unmount();

  return background;
}

describe("input-group", () => {
  describe("the disabled look", () => {
    beforeAll(addStylesheet);

    describe.each(["light", "dark"])("in the %s color scheme", (scheme) => {
      let plain: string | undefined;
      let disabled: string | undefined;

      beforeAll(() => {
        document.documentElement.classList.toggle("dark", scheme === "dark");
        plain = backgroundOf(
          <InputGroup>
            <InputGroupInput />
          </InputGroup>,
        );
        disabled = backgroundOf(
          <InputGroup>
            <InputGroupInput disabled />
          </InputGroup>,
        );
      });

      test("shows when the control is disabled", () => {
        expect(disabled).toBeDefined();
        expect(disabled).not.toBe(plain);
      });

      test.each(Object.entries(DISABLED))("shows on %s", (_, ui) => {
        expect(backgroundOf(ui)).toBe(disabled);
      });

      test.each(Object.entries(WORKING))("does not show for %s", (_, ui) => {
        expect(backgroundOf(ui)).toBe(plain);
      });
    });

    test("stays on the button that is disabled", () => {
      render(WORKING["a button in an addon"]);

      expect(getComputedStyle(screen.getByRole("button")).opacity).toBe("0.5");
    });
  });

  describe("the look of an error", () => {
    beforeAll(addStylesheet);

    function borderOf(ui: ReactElement): string {
      const { unmount } = render(ui);
      const { borderTopColor } = getComputedStyle(screen.getByRole("group", { name: "Address" }));

      unmount();

      return borderTopColor;
    }

    test("shows for the control, not for a button in an addon", () => {
      const [plain, onControl, onButton] = [
        [{}, {}] as const,
        [{ "aria-invalid": true }, {}] as const,
        [{}, { "aria-invalid": true }] as const,
      ].map(([control, button]) =>
        borderOf(
          <InputGroup aria-label="Address">
            <InputGroupInput {...control} />
            <InputGroupAddon>
              <InputGroupButton {...button}>Check</InputGroupButton>
            </InputGroupAddon>
          </InputGroup>,
        ),
      );

      expect(onControl).not.toBe(plain);
      expect(onButton).toBe(plain);
    });
  });

  describe("a press on an addon", () => {
    test.each(
      Object.entries({
        "a checkbox": <Checkbox data-testid="press" />,
        "a link": (
          <a data-testid="press" href="#terms">
            Terms
          </a>
        ),
        "a native select": <NativeSelect data-testid="press" />,
        "an icon in a link": (
          <a aria-label="Terms" href="#terms">
            <svg data-testid="press" />
          </a>
        ),
        "an input": <input data-testid="press" />,
        "something with a tab index": (
          <InputGroupText data-testid="press" tabIndex={0}>
            Ctrl K
          </InputGroupText>
        ),
        "the label of a checkbox": (
          <>
            <Checkbox id="copy" />
            <Label data-testid="press" htmlFor="copy">
              Send me a copy
            </Label>
          </>
        ),
      }),
    )("leaves the focus to %s", async (_, addon) => {
      const user = userEvent.setup();
      const onFocus = vi.fn();
      render(
        <InputGroup>
          <InputGroupInput onFocus={onFocus} />
          <InputGroupAddon data-testid="addon">{addon}</InputGroupAddon>
        </InputGroup>,
      );

      await user.click(screen.getByTestId("press"));

      expect(screen.getByTestId("addon")).toContainElement(document.activeElement as HTMLElement);
      expect(onFocus).not.toHaveBeenCalled();
    });

    test.each(
      Object.entries({
        "its text": <InputGroupText data-testid="press">https://</InputGroupText>,
        "text beside an input of its own": (
          <>
            <InputGroupText data-testid="press">+</InputGroupText>
            <input aria-label="Country code" />
          </>
        ),
        "the control's label": (
          <Label data-testid="press" htmlFor="control">
            https://
          </Label>
        ),
      }),
    )("moves the focus to the control from %s", async (_, addon) => {
      const user = userEvent.setup();
      const onBlur = vi.fn();
      render(
        <InputGroup>
          <InputGroupAddon>{addon}</InputGroupAddon>
          <InputGroupInput data-testid="control" id="control" onBlur={onBlur} />
        </InputGroup>,
      );

      await user.click(screen.getByTestId("press"));

      expect(screen.getByTestId("control")).toHaveFocus();

      await user.click(screen.getByTestId("press"));

      expect(screen.getByTestId("control")).toHaveFocus();
      expect(onBlur).not.toHaveBeenCalled();
    });

    test("moves the focus once a finger is lifted, since it may have come down to scroll", async () => {
      const user = userEvent.setup();
      render(
        <InputGroup>
          <InputGroupAddon>https://</InputGroupAddon>
          <InputGroupInput aria-label="Address" />
        </InputGroup>,
      );

      await user.pointer({ keys: "[TouchA>]", target: screen.getByText("https://") });

      expect(document.body).toHaveFocus();

      await user.pointer("[/TouchA]");

      expect(screen.getByRole("textbox", { name: "Address" })).toHaveFocus();
    });

    test("runs a handler of the caller's first, which can keep the focus where it is", async () => {
      const user = userEvent.setup();
      const onPointerDown = vi.fn();
      render(
        <InputGroup>
          <InputGroupAddon onPointerDown={onPointerDown}>https://</InputGroupAddon>
          <InputGroupInput aria-label="Address" />
          <InputGroupAddon
            align="inline-end"
            onPointerDown={(event) => {
              event.preventDefault();
            }}
          >
            .com
          </InputGroupAddon>
        </InputGroup>,
      );
      const control = screen.getByRole("textbox", { name: "Address" });

      await user.click(screen.getByText(".com"));

      expect(control).not.toHaveFocus();

      await user.click(screen.getByText("https://"));

      expect(control).toHaveFocus();
      expect(onPointerDown).toHaveBeenCalledTimes(1);
    });

    test("keeps the focus where it is for a prevented press that sends a `mousedown` all the same", () => {
      render(
        <InputGroup>
          <InputGroupAddon
            onPointerDown={(event) => {
              event.preventDefault();
            }}
          >
            https://
          </InputGroupAddon>
          <InputGroupInput aria-label="Address" />
        </InputGroup>,
      );

      fireEvent.pointerDown(screen.getByText("https://"), { pointerType: "touch" });
      fireEvent.mouseDown(screen.getByText("https://"));

      expect(document.body).toHaveFocus();
    });

    test("moves the focus to a CommandInput from its icon", async () => {
      const user = userEvent.setup();
      const { container } = render(
        <Command>
          <CommandInput />
        </Command>,
      );
      const [icon] = container.querySelectorAll("svg");

      await user.click(icon as SVGElement);

      expect(screen.getByRole("combobox")).toHaveFocus();
    });

    test("does not count in a popover opened from it", async () => {
      vi.stubGlobal(
        "ResizeObserver",
        class {
          disconnect(): void {}
          observe(): void {}
          unobserve(): void {}
        },
      );

      const user = userEvent.setup();
      render(
        <InputGroup>
          <InputGroupInput data-testid="control" />
          <InputGroupAddon align="inline-end">
            <Popover>
              <PopoverTrigger asChild>
                <InputGroupButton>Pick</InputGroupButton>
              </PopoverTrigger>
              <PopoverContent>
                <p>The days of a month</p>
              </PopoverContent>
            </Popover>
          </InputGroupAddon>
        </InputGroup>,
      );

      await user.click(screen.getByRole("button", { name: "Pick" }));
      await user.click(screen.getByText("The days of a month"));

      expect(screen.getByText("The days of a month")).toBeInTheDocument();
      expect(screen.getByTestId("control")).not.toHaveFocus();
      vi.unstubAllGlobals();
    });
  });
});
