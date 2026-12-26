import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, JSX } from "react";

import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot, REGEXP_ONLY_DIGITS } from "#components/input-otp";
import { Label } from "#components/label";

function setup(
  { maxLength = 2, ...props }: Partial<Omit<ComponentProps<typeof InputOTP>, "render">> = {},
  onReset?: ComponentProps<"form">["onReset"],
): void {
  render(
    <form onReset={onReset}>
      <Label htmlFor="code">Verification code</Label>
      <InputOTP id="code" maxLength={maxLength} {...props}>
        <InputOTPGroup>
          {Array.from({ length: maxLength }, (_, index) => (
            <InputOTPSlot key={index} data-testid={`slot-${index}`} index={index} />
          ))}
        </InputOTPGroup>
      </InputOTP>
      <button type="reset">Reset</button>
    </form>,
  );
}

/** Focuses the code as a browser does; Tab of user-event then selects all of it, over the slot input-otp picks. */
function focusCode(): void {
  act(() => {
    screen.getByRole("textbox").focus();
  });
}

/** The slots the next key or paste goes to, counting from 0. */
function activeSlots(): ReadonlyArray<number> {
  return screen.getAllByTestId(/^slot-/).flatMap((slot, index) => (slot.dataset["active"] === "true" ? [index] : []));
}

/** What the slots show, an empty one as `_`. */
function code(): string {
  return screen
    .getAllByTestId(/^slot-/)
    .map((slot) => slot.textContent || "_")
    .join("");
}

describe("input-otp", () => {
  beforeEach(() => {
    // input-otp reads both on mount, and jsdom has neither.
    vi.stubGlobal(
      "ResizeObserver",
      class {
        disconnect(): void {}
        observe(): void {}
        unobserve(): void {}
      },
    );
    document.elementFromPoint = (): null => null;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("takes its name from a Label", () => {
    setup();

    expect(screen.getByRole("textbox", { name: "Verification code" })).toBeInTheDocument();
  });

  test("shows the placeholder's characters while the code is empty", () => {
    setup({ placeholder: "12" });

    expect(screen.getByTestId("slot-0")).toHaveTextContent("1");
    expect(screen.getByTestId("slot-1")).toHaveTextContent("2");
  });

  test("drops the placeholder once there is a character", () => {
    setup({ placeholder: "12", value: "9" });

    expect(screen.getByTestId("slot-0")).toHaveTextContent("9");
    expect(screen.getByTestId("slot-1")).toBeEmptyDOMElement();
  });

  describe("a code it starts with", () => {
    test("fills the slots, and React finds no fault in the input", () => {
      const error = vi.spyOn(console, "error").mockImplementation(() => {});

      setup({ defaultValue: "12", maxLength: 3 });

      expect(code()).toBe("12_");
      expect(screen.getByRole("textbox")).toHaveValue("12");
      expect(error.mock.calls).toEqual([]);

      error.mockRestore();
    });

    test("can be typed over, and `onChange` gets each code", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();

      setup({ defaultValue: "1", maxLength: 3, onChange });

      await user.type(screen.getByRole("textbox"), "23");

      expect(code()).toBe("123");
      expect(onChange.mock.calls).toEqual([["12"], ["123"]]);
    });
  });

  describe("`onComplete`", () => {
    test("gets a whole code whose last character is typed over", async () => {
      const user = userEvent.setup();
      const onComplete = vi.fn();

      setup({ defaultValue: "123", maxLength: 3, onComplete });

      focusCode();
      await user.keyboard("4");

      expect(code()).toBe("124");
      expect(onComplete.mock.calls).toEqual([["124"]]);
    });

    test("gets each whole code of an app that keeps it itself", () => {
      const onComplete = vi.fn();
      const draw = (value: string): JSX.Element => (
        <InputOTP maxLength={3} value={value} onComplete={onComplete}>
          <InputOTPSlot index={0} />
        </InputOTP>
      );
      const { rerender } = render(draw("123"));

      expect(onComplete).not.toHaveBeenCalled();

      for (const value of ["123", "12", "124", "125"]) {
        rerender(draw(value));
      }

      expect(onComplete.mock.calls).toEqual([["124"], ["125"]]);
    });
  });

  describe("a form reset", () => {
    test.each([
      ["the code it started with", "12", "12_"],
      ["no code", undefined, "___"],
    ])("goes back to %s", async (_, defaultValue, expected) => {
      const user = userEvent.setup();
      const onChange = vi.fn();

      setup({ defaultValue, maxLength: 3, onChange });

      await user.clear(screen.getByRole("textbox"));
      await user.type(screen.getByRole("textbox"), "987");
      onChange.mockClear();
      await user.click(screen.getByRole("button", { name: "Reset" }));

      expect(code()).toBe(expected);
      expect(onChange.mock.calls).toEqual([[defaultValue ?? ""]]);
    });

    test("that the app prevents leaves the code and calls nothing", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();

      setup({ defaultValue: "12", maxLength: 3, onChange }, (event) => {
        event.preventDefault();
      });

      await user.type(screen.getByRole("textbox"), "9");
      onChange.mockClear();
      await user.click(screen.getByRole("button", { name: "Reset" }));

      expect(code()).toBe("129");
      expect(onChange).not.toHaveBeenCalled();
    });

    test("of a code nobody changed calls nothing", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();

      setup({ defaultValue: "12", onChange });

      await user.click(screen.getByRole("button", { name: "Reset" }));

      expect(code()).toBe("12");
      expect(onChange).not.toHaveBeenCalled();
    });

    test("leaves a code that the app keeps to the app", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();

      setup({ onChange, value: "98" });

      await user.click(screen.getByRole("button", { name: "Reset" }));

      expect(code()).toBe("98");
      expect(screen.getByRole("textbox")).toHaveValue("98");
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe("pasting", () => {
    test.each([
      ["a dash", "123-456"],
      ["a space", "123 456"],
      ["an en dash", "123\u2013456"],
      ["a no-break space", "123\u00A0456"],
      ["a line break around it", "\n123456\n"],
      ["a space of no width", "12\u200B34\u200C56"],
      ["nothing in it to drop", "123456"],
    ])("a code with %s fills every slot", async (_, pasted) => {
      const user = userEvent.setup();
      const onComplete = vi.fn();

      setup({ maxLength: 6, onComplete, pattern: REGEXP_ONLY_DIGITS });

      await user.tab();
      await user.paste(pasted);

      expect(code()).toBe("123456");
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(onComplete).toHaveBeenCalledWith("123456");
    });

    test.each([
      ["a full one", "123456"],
      ["one that is half typed", "123"],
    ])("a whole code takes the place of %s", async (_, defaultValue) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const onComplete = vi.fn();

      setup({ defaultValue, maxLength: 6, onChange, onComplete, pattern: REGEXP_ONLY_DIGITS });

      focusCode();
      await user.paste("654-321");

      expect(code()).toBe("654321");
      expect(onChange.mock.calls).toEqual([["654321"]]);
      expect(onComplete.mock.calls).toEqual([["654321"]]);
      expect(activeSlots()).toEqual([5]);
    });

    test.each([
      ["over the last slot of a full one", "123456", "98", "123459"],
      ["at the end of one that is half typed", "123", "98", "12398_"],
    ])("a part of a code goes in %s", async (_, defaultValue, pasted, expected) => {
      const user = userEvent.setup();

      setup({ defaultValue, maxLength: 6, pattern: REGEXP_ONLY_DIGITS });

      focusCode();
      await user.paste(pasted);

      expect(code()).toBe(expected);
    });

    test("a whole code that breaks the pattern changes nothing, nor what is selected", async () => {
      const user = userEvent.setup();

      setup({ defaultValue: "123456", maxLength: 6, pattern: REGEXP_ONLY_DIGITS });

      focusCode();
      await user.paste("65432a");

      expect(code()).toBe("123456");
      expect(activeSlots()).toEqual([5]);
    });

    test("a transformer of the app's own runs once, and its `onPaste` once the code is in", async () => {
      const user = userEvent.setup();
      const pasteTransformer = vi.fn((pasted: string) => pasted.replace("G-", ""));
      const seen: Array<string> = [];

      setup({
        defaultValue: "123456",
        maxLength: 6,
        onPaste: (event) => {
          seen.push(event.currentTarget.value);
        },
        pasteTransformer,
      });

      focusCode();
      await user.paste("G-654321");

      expect(code()).toBe("654321");
      expect(pasteTransformer.mock.calls).toEqual([["G-654321"]]);
      expect(seen).toEqual(["654321"]);
    });

    test("a transformer of the app's own wins over the default", async () => {
      const user = userEvent.setup();

      setup({ maxLength: 7, pasteTransformer: (pasted) => pasted.toUpperCase() });

      await user.tab();
      await user.paste("ab1-2cd");

      expect(code()).toBe("AB1-2CD");
    });

    test.each([
      ["the default transformer", {}],
      ["one of the app's own", { pasteTransformer: (pasted: string) => pasted }],
    ])("a read-only code stays as it is, with %s", async (_, props) => {
      const user = userEvent.setup();
      const onChange = vi.fn();

      setup({ maxLength: 6, onChange, readOnly: true, value: "111111", ...props });

      await user.tab();
      await user.paste("999999");

      expect(code()).toBe("111111");
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  test("a class on the separator adds to its own", () => {
    render(<InputOTPSeparator className="px-2 text-muted-foreground" />);

    expect(screen.getByRole("separator")).toHaveClass("flex", "items-center", "px-2", "text-muted-foreground");
  });
});
