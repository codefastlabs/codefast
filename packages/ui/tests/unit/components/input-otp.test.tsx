import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";

import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot, REGEXP_ONLY_DIGITS } from "#components/input-otp";
import { Label } from "#components/label";

function setup({ maxLength = 2, ...props }: Partial<Omit<ComponentProps<typeof InputOTP>, "render">> = {}): void {
  render(
    <>
      <Label htmlFor="code">Verification code</Label>
      <InputOTP id="code" maxLength={maxLength} {...props}>
        <InputOTPGroup>
          {Array.from({ length: maxLength }, (_, index) => (
            <InputOTPSlot key={index} data-testid={`slot-${index}`} index={index} />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </>,
  );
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
