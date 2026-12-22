import { render, screen } from "@testing-library/react";

import { InputOTP, InputOTPGroup, InputOTPSlot } from "#components/input-otp";
import { Label } from "#components/label";

function setup(props: { readonly placeholder?: string; readonly value?: string } = {}): void {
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

  render(
    <>
      <Label htmlFor="code">Verification code</Label>
      <InputOTP id="code" maxLength={2} {...props}>
        <InputOTPGroup>
          <InputOTPSlot data-testid="slot-0" index={0} />
          <InputOTPSlot data-testid="slot-1" index={1} />
        </InputOTPGroup>
      </InputOTP>
    </>,
  );
}

describe("input-otp", () => {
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
});
