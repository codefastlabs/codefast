import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import type { ComponentProps, JSX, ReactNode, RefObject } from "react";
import { createRef, useId, useState } from "react";
import { flushSync } from "react-dom";
import { renderToString } from "react-dom/server";
import type { Mock } from "vitest";
import { onTestFinished } from "vitest";

import type { InputNumberProps } from "#primitives/input-number";
import {
  InputNumber,
  InputNumberDecrementButton,
  InputNumberField,
  InputNumberIncrementButton,
} from "#primitives/input-number";
import { gatherFormData } from "#tests/unit/support/form-data";

const PERCENT = { maximumFractionDigits: 0, style: "percent" } as const;
const USD = { currency: "USD", style: "currency" } as const;
const VND = { currency: "VND", style: "currency" } as const;

/**
 * Renders a field between its two buttons, in English unless the props name another locale.
 */
function renderInputNumber(props: InputNumberProps): {
  field: HTMLInputElement;
  handleChange: Mock<(value?: number) => void>;
  user: UserEvent;
} {
  const handleChange = vi.fn<(value?: number) => void>();

  render(
    <InputNumber locale="en-US" onChange={handleChange} {...props}>
      <InputNumberDecrementButton>-</InputNumberDecrementButton>
      <InputNumberField />
      <InputNumberIncrementButton>+</InputNumberIncrementButton>
    </InputNumber>,
  );

  return { field: screen.getByRole<HTMLInputElement>("spinbutton"), handleChange, user: userEvent.setup() };
}

/**
 * What an app does with a number it is asked to take.
 */
type Answer = (nextValue: number | undefined, setValue: (value?: number) => void) => void;

const takeIt: Answer = (nextValue, setValue) => {
  setValue(nextValue);
};

/**
 * Renders a field whose number an app holds, between its two buttons.
 */
function renderHeldInputNumber(
  firstValue: number | undefined,
  answer: Answer,
  props?: InputNumberProps,
): { field: HTMLInputElement; handleChange: Mock<(value?: number) => void>; user: UserEvent } {
  const handleChange = vi.fn<(value?: number) => void>();

  function App(): ReactNode {
    const [value, setValue] = useState(firstValue);

    return (
      <InputNumber
        locale="en-US"
        {...props}
        value={value}
        onChange={(nextValue) => {
          handleChange(nextValue);
          answer(nextValue, setValue);
        }}
      >
        <InputNumberDecrementButton>-</InputNumberDecrementButton>
        <InputNumberField />
        <InputNumberIncrementButton>+</InputNumberIncrementButton>
      </InputNumber>
    );
  }

  render(<App />);

  return { field: screen.getByRole<HTMLInputElement>("spinbutton"), handleChange, user: userEvent.setup() };
}

describe("input-number", () => {
  describe("InputNumber", () => {
    test("renders correct structure", () => {
      render(
        <InputNumber data-testid="input-number">
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      expect(screen.getByTestId("input-number")).toBeInTheDocument();
      expect(screen.getByTestId("decrement-btn")).toBeInTheDocument();
      expect(screen.getByTestId("input-item")).toBeInTheDocument();
      expect(screen.getByTestId("increment-btn")).toBeInTheDocument();
    });

    test("works in uncontrolled mode with defaultValue", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" defaultValue={10}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      expect(input).toHaveValue("10");

      await user.click(screen.getByTestId("increment-btn"));
      expect(input).toHaveValue("11");

      await user.click(screen.getByTestId("decrement-btn"));
      expect(input).toHaveValue("10");
    });

    test("works in controlled mode", async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      const { rerender } = render(
        <InputNumber data-testid="input-number" value={10} onChange={handleChange}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      expect(input).toHaveValue("10");

      await user.click(screen.getByTestId("increment-btn"));

      expect(handleChange).toHaveBeenCalledWith(11);

      expect(input).toHaveValue("10");

      rerender(
        <InputNumber data-testid="input-number" value={12} onChange={handleChange}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      expect(input).toHaveValue("12");
    });

    test("respects min/max constraints", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" defaultValue={5} max={10} min={0}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");
      const incrementButton = screen.getByTestId("increment-btn");
      const decrementButton = screen.getByTestId("decrement-btn");

      for (let index = 0; index < 10; index++) {
        await user.click(incrementButton);
      }

      expect(input).toHaveValue("10");
      await user.click(incrementButton);
      expect(input).toHaveValue("10");

      for (let index = 0; index < 15; index++) {
        await user.click(decrementButton);
      }

      expect(input).toHaveValue("0");
      await user.click(decrementButton);
      expect(input).toHaveValue("0");
    });

    test("formats value according to formatOptions", () => {
      render(
        <InputNumber
          data-testid="input-number"
          defaultValue={1000.5}
          formatOptions={{ currency: "USD", style: "currency" }}
        >
          <InputNumberField data-testid="input-item" />
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      expect(input).toHaveValue("$1,000.50");
    });

    test("parses input value correctly", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" defaultValue={10}>
          <InputNumberField data-testid="input-item" />
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.clear(input);
      await user.type(input, "25.5");
      await user.tab();

      expect(input).toHaveValue("25.5");
    });

    test("handles keyboard navigation correctly", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" defaultValue={10} max={100} min={0} step={5}>
          <InputNumberField data-testid="input-item" />
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      input.focus();

      await user.keyboard("{ArrowUp}");
      expect(input).toHaveValue("15");

      await user.keyboard("{ArrowDown}");
      expect(input).toHaveValue("10");

      await user.keyboard("{PageDown}");
      expect(input).toHaveValue("0");

      await user.keyboard("{PageUp}");
      expect(input).toHaveValue("100");
    });

    test("should handle Enter key press to confirm entered value", async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" defaultValue={5} onChange={handleChange}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.clear(input);
      await user.type(input, "42");

      await user.keyboard("{Enter}");

      expect(input).toHaveValue("42");

      expect(handleChange).toHaveBeenCalledWith(42);
    });

    test("should handle Enter key press with percentage values", async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      render(
        <InputNumber
          data-testid="input-number"
          defaultValue={0.5}
          formatOptions={{ style: "percent" }}
          onChange={handleChange}
        >
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      expect(input).toHaveValue("50%");

      await user.clear(input);
      await user.type(input, "75");

      await user.keyboard("{Enter}");

      expect(input).toHaveValue("75%");

      expect(handleChange).toHaveBeenCalledWith(0.75);
    });

    test("should respect min/max constraints when pressing Enter", async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" defaultValue={5} max={10} min={0} onChange={handleChange}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.clear(input);
      await user.type(input, "15");
      await user.keyboard("{Enter}");

      expect(input).toHaveValue("10");
      expect(handleChange).toHaveBeenLastCalledWith(10);

      await user.clear(input);
      await user.type(input, "-5");
      await user.keyboard("{Enter}");

      expect(input).toHaveValue("0");
      expect(handleChange).toHaveBeenLastCalledWith(0);
    });

    test("should handle Enter correctly with invalid values", async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" defaultValue={5} onChange={handleChange}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.clear(input);
      await user.type(input, "abc");
      await user.keyboard("{Enter}");

      expect(input).toHaveValue("");
      expect(handleChange).toHaveBeenLastCalledWith(undefined);

      await user.clear(input);
      await user.keyboard("{Enter}");

      expect(input).toHaveValue("");

      expect(handleChange).toHaveBeenLastCalledWith(undefined);
    });

    test("handles special input cases correctly", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" max={100} min={0}>
          <InputNumberField data-testid="input-item" />
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.clear(input);
      await user.tab();
      expect(input).toHaveValue("");

      await user.clear(input);
      await user.type(input, "abc");
      await user.tab();
      expect(input).toHaveValue("");

      await user.clear(input);
      await user.type(input, "150");
      await user.tab();
      expect(input).toHaveValue("100");

      await user.clear(input);
      await user.type(input, "-10");
      await user.tab();
      expect(input).toHaveValue("0");
    });

    test("respects disabled state", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber disabled data-testid="input-number" defaultValue={10}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      expect(screen.getByTestId("input-item")).toBeDisabled();
      expect(screen.getByTestId("decrement-btn")).toBeDisabled();
      expect(screen.getByTestId("increment-btn")).toBeDisabled();

      await user.click(screen.getByTestId("increment-btn"));
      expect(screen.getByTestId("input-item")).toHaveValue("10");
    });

    test("should increment value on wheel up event when input is focused", async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();

      render(
        <InputNumber data-testid="input-number" defaultValue={5} onChange={handleChange}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.click(input);

      fireEvent.wheel(input, { deltaY: -100 });

      expect(input).toHaveValue("6");
      expect(handleChange).toHaveBeenCalledWith(6);
    });

    test("should decrement value on wheel down event when input is focused", async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" defaultValue={5} onChange={handleChange}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.click(input);

      fireEvent.wheel(input, { deltaY: 100 });

      expect(input).toHaveValue("4");
      expect(handleChange).toHaveBeenCalledWith(4);
    });

    test("should respect min/max constraints on wheel events", async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" defaultValue={9} max={10} min={0} onChange={handleChange}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.click(input);

      fireEvent.wheel(input, { deltaY: -100 });
      expect(input).toHaveValue("10");

      fireEvent.wheel(input, { deltaY: -100 });
      expect(input).toHaveValue("10");

      fireEvent.wheel(input, { deltaY: 100 });
      expect(input).toHaveValue("9");

      render(
        <InputNumber data-testid="input-number-min" defaultValue={1} max={10} min={0} onChange={handleChange}>
          <InputNumberDecrementButton data-testid="decrement-btn-min">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item-min" />
          <InputNumberIncrementButton data-testid="increment-btn-min">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const minInput = screen.getByTestId("input-item-min");

      await user.click(minInput);

      fireEvent.wheel(minInput, { deltaY: 100 });
      expect(minInput).toHaveValue("0");

      fireEvent.wheel(minInput, { deltaY: 100 });
      expect(minInput).toHaveValue("0");
    });

    test("should honor step value when using wheel events", async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" defaultValue={5} step={0.5} onChange={handleChange}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.click(input);

      fireEvent.wheel(input, { deltaY: -100 });
      expect(input).toHaveValue("5.5");
      expect(handleChange).toHaveBeenCalledWith(5.5);

      fireEvent.wheel(input, { deltaY: 100 });
      expect(input).toHaveValue("5");
      expect(handleChange).toHaveBeenCalledWith(5);
    });

    test("should not respond to wheel events when disabled", async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      render(
        <InputNumber disabled data-testid="input-number" defaultValue={5} onChange={handleChange}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.click(input);

      fireEvent.wheel(input, { deltaY: -100 });
      fireEvent.wheel(input, { deltaY: 100 });

      expect(input).toHaveValue("5");
      expect(handleChange).not.toHaveBeenCalled();
    });

    test("should not respond to wheel events when not focused", () => {
      const handleChange = vi.fn();

      render(
        <InputNumber data-testid="input-number" defaultValue={5} onChange={handleChange}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      fireEvent.wheel(input, { deltaY: -100 });

      expect(input).toHaveValue("5");
      expect(handleChange).not.toHaveBeenCalled();
    });

    describe("InputNumber - Continuous Increment/Decrement", () => {
      beforeEach(() => {
        vi.useFakeTimers();
        userEvent.setup({
          delay: null,
          advanceTimers: vi.advanceTimersByTime.bind(vi),
        });
      });

      afterEach(() => {
        vi.useRealTimers();
        vi.clearAllMocks();
      });

      test("should increment continuously when increment button is pressed and held", async () => {
        const onChange = vi.fn();

        render(
          <InputNumber data-testid="input-number" defaultValue={5} onChange={onChange}>
            <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
            <InputNumberField data-testid="input-item" />
            <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
          </InputNumber>,
        );

        const input = screen.getByTestId("input-item");
        const incrementButton = screen.getByTestId("increment-btn");

        expect(input).toHaveValue("5");

        await act(async () => {
          fireEvent.pointerDown(incrementButton);
        });
        expect(input).toHaveValue("6");

        await act(async () => {
          await vi.advanceTimersByTimeAsync(200);
        });
        expect(input).toHaveValue("7");

        await act(async () => {
          await vi.advanceTimersByTimeAsync(100);
        });
        expect(input).toHaveValue("8");

        await act(async () => {
          await vi.advanceTimersByTimeAsync(100);
        });
        expect(input).toHaveValue("9");

        fireEvent.pointerUp(incrementButton);

        await vi.advanceTimersByTimeAsync(500);
        expect(input).toHaveValue("9");
      });

      test("should decrement continuously when decrement button is pressed and held", async () => {
        const onChange = vi.fn();

        render(
          <InputNumber data-testid="input-number" defaultValue={10} onChange={onChange}>
            <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
            <InputNumberField data-testid="input-item" />
            <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
          </InputNumber>,
        );

        const input = screen.getByTestId("input-item");
        const decrementButton = screen.getByTestId("decrement-btn");

        expect(input).toHaveValue("10");

        await act(async () => {
          fireEvent.pointerDown(decrementButton);
        });
        expect(input).toHaveValue("9");

        await act(async () => {
          await vi.advanceTimersByTimeAsync(200);
        });
        expect(input).toHaveValue("8");

        await act(async () => {
          await vi.advanceTimersByTimeAsync(100);
        });
        expect(input).toHaveValue("7");

        fireEvent.pointerUp(decrementButton);

        await vi.advanceTimersByTimeAsync(500);
        expect(input).toHaveValue("7");
      });

      test("should stop incrementing when pointer leaves the button", async () => {
        render(
          <InputNumber data-testid="input-number" defaultValue={5}>
            <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
            <InputNumberField data-testid="input-item" />
            <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
          </InputNumber>,
        );

        const input = screen.getByTestId("input-item");
        const incrementButton = screen.getByTestId("increment-btn");

        await act(async () => {
          fireEvent.pointerDown(incrementButton);
        });
        expect(input).toHaveValue("6");

        await act(async () => {
          await vi.advanceTimersByTimeAsync(200);
        });
        expect(input).toHaveValue("7");

        fireEvent.pointerLeave(incrementButton);

        await vi.advanceTimersByTimeAsync(500);
        expect(input).toHaveValue("7");
      });

      test("stops once two fingers have let go of the button", () => {
        const { field } = renderInputNumber({ defaultValue: 5 });
        const button = screen.getByRole("button", { name: "+" });

        fireEvent.pointerDown(button, { pointerId: 1 });
        fireEvent.pointerDown(button, { pointerId: 2 });
        fireEvent.pointerUp(button, { pointerId: 1 });
        fireEvent.pointerUp(button, { pointerId: 2 });

        expect(field).toHaveValue("7");

        act(() => {
          vi.advanceTimersByTime(1000);
        });

        expect(field).toHaveValue("7");
      });

      test("stops at the bound, also in an app that renders within `onChange`", () => {
        const { field } = renderHeldInputNumber(
          4,
          (nextValue, setValue) => {
            flushSync(() => {
              setValue(nextValue);
            });
          },
          { max: 6 },
        );

        fireEvent.pointerDown(screen.getByRole("button", { name: "+" }));
        act(() => {
          vi.advanceTimersByTime(1000);
        });

        expect(field).toHaveValue("6");
        // The button is off there, so no release would end a timer that is left.
        expect(vi.getTimerCount()).toBe(0);
      });
    });

    test("applies step size correctly", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" defaultValue={5} step={2.5}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.click(screen.getByTestId("increment-btn"));
      expect(input).toHaveValue("7.5");

      await user.click(screen.getByTestId("decrement-btn"));
      expect(input).toHaveValue("5");
    });

    test("formats numbers according to formatOptions", () => {
      render(
        <InputNumber
          data-testid="input-number"
          defaultValue={1234.5}
          formatOptions={{ currency: "USD", style: "currency" }}
        >
          <InputNumberField data-testid="input-item" />
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      expect(input).toHaveValue("$1,234.50");
    });

    test("disables all interactions when disabled", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber disabled data-testid="input-number" defaultValue={5}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      expect(input).toBeDisabled();

      const incrementButton = screen.getByTestId("increment-btn");
      const decrementButton = screen.getByTestId("decrement-btn");

      expect(incrementButton).toBeDisabled();
      expect(decrementButton).toBeDisabled();

      await user.click(incrementButton);
      expect(input).toHaveValue("5");
    });

    test("has no accessibility violations", async () => {
      const TestComponent = (): ReactNode => {
        const id = useId();

        return (
          <div>
            <label htmlFor={`${id}-number-input`}>Number Input</label>
            <InputNumber data-testid="input-number" defaultValue={5} id={`${id}-number-input`}>
              <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
              <InputNumberField aria-labelledby={`${id}-number-label`} data-testid="input-item" />
              <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
            </InputNumber>
          </div>
        );
      };

      const { container } = render(<TestComponent />);

      const results = await axe(container);

      expect(results).toHaveNoViolations();
    });

    test("passes id to InputNumberItem", () => {
      render(
        <InputNumber data-testid="input-number" id="test-id">
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      expect(input).toHaveAttribute("id", "test-id");
    });

    test("supports keyboard operations (Enter and Space) on buttons", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" defaultValue={5}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      expect(input).toHaveValue("5");

      screen.getByTestId("increment-btn").focus();
      await user.keyboard("{Enter}");
      expect(input).toHaveValue("6");

      await user.keyboard(" ");
      expect(input).toHaveValue("7");

      screen.getByTestId("decrement-btn").focus();
      await user.keyboard("{Enter}");
      expect(input).toHaveValue("6");

      await user.keyboard(" ");
      expect(input).toHaveValue("5");
    });

    test("allows function keys (F1-F12) in input", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="input-number" defaultValue={5}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.click(input);

      const preventDefaultMock = vi.fn();

      const functionKeys = ["F1", "F5", "F12"];

      for (const key of functionKeys) {
        const keyboardEvent = new KeyboardEvent("keydown", {
          bubbles: true,
          cancelable: true,
          key,
        });

        Object.defineProperty(keyboardEvent, "preventDefault", {
          value: preventDefaultMock,
        });

        input.dispatchEvent(keyboardEvent);
      }

      expect(preventDefaultMock).not.toHaveBeenCalled();
    });

    test("inputNumber resets when form is reset", async () => {
      const user = userEvent.setup();

      render(
        <form data-testid="test-form">
          <InputNumber data-testid="input-number" defaultValue={5}>
            <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
            <InputNumberField data-testid="input-item" />
            <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
          </InputNumber>
          <button data-testid="reset-button" type="reset">
            Reset
          </button>
        </form>,
      );

      const input = screen.getByTestId("input-item");
      const incrementButton = screen.getByTestId("increment-btn");
      const resetButton = screen.getByTestId("reset-button");

      expect(input).toHaveValue("5");

      await user.click(incrementButton);
      await user.click(incrementButton);
      expect(input).toHaveValue("7");

      await user.click(resetButton);

      expect(input).toHaveValue("5");

      await user.clear(input);
      await user.type(input, "42");
      expect(input).toHaveValue("42");

      await user.click(resetButton);

      expect(input).toHaveValue("5");
    });
  });

  describe("an amount nobody changed", () => {
    test("takes a decimal separator typed after a thousands separator", async () => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 1249.5, formatOptions: USD });

      await user.click(field);
      await user.keyboard("{End}{Backspace}{Backspace}{Backspace}.75");
      await user.tab();

      expect(field).toHaveValue("$1,249.75");
      expect(handleChange.mock.calls).toEqual([[1249.75]]);
    });

    test("takes a decimal separator typed over a selection that holds the old one", async () => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 1249.5, formatOptions: USD });

      await user.click(field);
      field.setSelectionRange("$1,249".length, "$1,249.50".length);
      await user.keyboard(".75");
      await user.tab();

      expect(field).toHaveValue("$1,249.75");
      expect(handleChange.mock.calls).toEqual([[1249.75]]);
    });

    test.each([
      ["a number the text rounds", { defaultValue: 0.125, formatOptions: PERCENT }, "13%"],
      ["a minus sign that is not a hyphen", { defaultValue: -5, locale: "sv-SE" }, "\u22125"],
      ["digits of another script", { defaultValue: 12, locale: "ar-EG" }, "\u0661\u0662"],
    ] satisfies Array<[string, InputNumberProps, string]>)(
      "stays as it is when someone passes through the field: %s",
      async (_, props, text) => {
        const { field, handleChange, user } = renderInputNumber(props);

        await user.click(field);
        await user.tab();

        expect(field).toHaveValue(text);
        expect(field).toHaveAttribute("aria-valuenow", String(props.defaultValue));
        expect(handleChange).not.toHaveBeenCalled();
      },
    );

    test("stays as it is in a field that has the focus from the start", async () => {
      const handleChange = vi.fn<(value?: number) => void>();
      const user = userEvent.setup();

      render(
        <InputNumber defaultValue={0.125} formatOptions={PERCENT} locale="en-US" onChange={handleChange}>
          <InputNumberField
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- the focus it has from the start is what this tests
            autoFocus
          />
        </InputNumber>,
      );
      await user.tab();

      expect(screen.getByRole("spinbutton")).not.toHaveFocus();
      expect(handleChange).not.toHaveBeenCalled();
    });

    test("takes the text that was there when someone types it again", async () => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 0.125, formatOptions: PERCENT });

      await user.clear(field);
      await user.type(field, "13%");
      await user.tab();

      expect(field).toHaveValue("13%");
      expect(handleChange.mock.calls).toEqual([[0.13]]);
    });

    test("takes a text that was set without an input event", () => {
      const { field, handleChange } = renderInputNumber({ defaultValue: 1 });

      fireEvent.change(field, { target: { value: "15" } });
      fireEvent.blur(field);

      expect(handleChange.mock.calls).toEqual([[15]]);
    });

    test("drops what was typed when the form is reset", async () => {
      const handleChange = vi.fn<(value?: number) => void>();
      const user = userEvent.setup();

      render(
        <form aria-label="Order">
          <InputNumber defaultValue={0.125} formatOptions={PERCENT} locale="en-US" onChange={handleChange}>
            <InputNumberField />
          </InputNumber>
        </form>,
      );

      const field = screen.getByRole("spinbutton");

      await user.type(field, "{Backspace}4");
      act(() => screen.getByRole<HTMLFormElement>("form").reset());
      await user.tab();

      expect(field).toHaveValue("13%");
      expect(handleChange).not.toHaveBeenCalled();
    });

    test("shows a value set from outside, but not over what someone is typing", async () => {
      const user = userEvent.setup();
      const getInputNumber = (value: number): ReactNode => (
        <InputNumber locale="en-US" value={value}>
          <InputNumberField />
        </InputNumber>
      );
      const { rerender } = render(getInputNumber(1));
      const field = screen.getByRole("spinbutton");

      await user.click(field);
      rerender(getInputNumber(20));

      expect(field).toHaveValue("20");

      await user.keyboard("{End}5");
      rerender(getInputNumber(30));

      expect(field).toHaveValue("205");

      act(() => field.blur());
      // As a browser fills in a field that nobody is in.
      fireEvent.change(field, { target: { value: "7" } });
      rerender(getInputNumber(40));

      expect(field).toHaveValue("40");
    });

    test("keeps its decimals through a step", async () => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 9.99, formatOptions: USD });

      await user.click(field);
      await user.keyboard("{ArrowUp}");

      expect(field).toHaveValue("$10.99");
      expect(handleChange.mock.calls).toEqual([[10.99]]);
    });

    test.each([
      ["from the number, not from the text that rounds it", 0.125, 0.05, "{ArrowUp}", 0.175],
      ["without floating-point drift", 0.1, 0.2, "{ArrowUp}", 0.3],
      ["without the drift of a sum that the value came from", 0.1 + 0.2, 0.3, "{ArrowUp}", 0.6],
      ["down to a small remainder", 100.1, 100, "{ArrowDown}", 0.1],
      ["by a number that JavaScript writes with an exponent", 0.000_000_1, 0.000_000_2, "{ArrowUp}", 0.000_000_3],
      ["from a number too small to write out", 1e-101, 1, "{ArrowUp}", 1],
    ])("steps %s", async (_, defaultValue, step, key, value) => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue, formatOptions: PERCENT, step });

      await user.click(field);
      await user.keyboard(key);

      expect(handleChange.mock.calls).toEqual([[value]]);
    });

    test("steps from what was typed", async () => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 1 });

      await user.clear(field);
      await user.type(field, "41.5");
      await user.keyboard("{ArrowUp}");

      expect(field).toHaveValue("42.5");
      expect(handleChange.mock.calls).toEqual([[42.5]]);
    });

    test("jumps to a bound that has more decimals than the step", async () => {
      const { field, user } = renderInputNumber({ defaultValue: 5, max: 9.75, min: 0.25 });

      await user.click(field);
      await user.keyboard("{PageUp}");
      expect(field).toHaveValue("9.75");

      await user.keyboard("{PageDown}");
      expect(field).toHaveValue("0.25");
    });

    test.each([
      ["the right button", { button: 2 }],
      ["the middle button", { button: 1 }],
      ["the main button with Control held, the secondary click of macOS", { button: 0, ctrlKey: true }],
    ])("does not step when someone presses a step button with %s", (_, press) => {
      const { field, handleChange } = renderInputNumber({ defaultValue: 1 });

      fireEvent.pointerDown(screen.getByRole("button", { name: "+" }), press);

      expect(field).toHaveValue("1");
      expect(handleChange).not.toHaveBeenCalled();
    });

    test.each([
      ["a sideways one", { deltaX: 60, deltaY: 0 }],
      ["a sideways one that is not quite level", { deltaX: 60, deltaY: 4 }],
      ["a pinch, which arrives with Control held", { ctrlKey: true, deltaY: 60 }],
    ])("leaves a wheel move that is not vertical to the browser: %s", async (_, move) => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 2 });

      await user.click(field);

      const isLeftToBrowser = fireEvent.wheel(field, move);

      expect(field).toHaveValue("2");
      expect(handleChange).not.toHaveBeenCalled();
      expect(isLeftToBrowser).toBe(true);
    });

    test("runs the field's own onInput", async () => {
      const handleInput = vi.fn();
      const user = userEvent.setup();

      render(
        <InputNumber>
          <InputNumberField onInput={handleInput} />
        </InputNumber>,
      );
      await user.type(screen.getByRole("spinbutton"), "42");

      expect(handleInput).toHaveBeenCalledTimes(2);
    });
  });

  describe("a step button pressed without a pointer", () => {
    test("steps on a `click` alone, as a screen reader or voice control sends it", () => {
      const { field, handleChange } = renderInputNumber({ defaultValue: 1 });

      fireEvent.click(screen.getByRole("button", { name: "+" }));
      fireEvent.click(screen.getByRole("button", { name: "+" }));
      fireEvent.click(screen.getByRole("button", { name: "-" }));

      expect(field).toHaveValue("2");
      expect(handleChange.mock.calls).toEqual([[2], [3], [2]]);
    });

    test.each([
      ["mouse", "[MouseLeft]"],
      ["finger", "[TouchA]"],
    ])("takes a press by %s, which ends in a `click`, for one step", async (_, keys) => {
      const { handleChange, user } = renderInputNumber({ defaultValue: 1 });

      await user.pointer({ keys, target: screen.getByRole("button", { name: "+" }) });
      await user.pointer({ keys, target: screen.getByRole("button", { name: "+" }) });

      expect(handleChange.mock.calls).toEqual([[2], [3]]);
    });

    test("does not step on the `click` that Safari sends for a press with Control held", () => {
      const { handleChange } = renderInputNumber({ defaultValue: 1 });
      const button = screen.getByRole("button", { name: "+" });

      fireEvent.pointerDown(button, { ctrlKey: true });
      fireEvent.pointerUp(button, { ctrlKey: true });
      fireEvent.click(button, { ctrlKey: true });

      expect(handleChange).not.toHaveBeenCalled();
    });

    test.each([
      [
        "was released beside the button",
        (button: HTMLElement) => {
          fireEvent.pointerLeave(button);
          fireEvent.pointerUp(document.body);
        },
      ],
      [
        "was too long for a tap",
        (button: HTMLElement) => {
          fireEvent.pointerUp(button);
        },
      ],
    ])("steps on a `click` that follows a press without one, which %s", (_, release) => {
      vi.useFakeTimers();
      onTestFinished(() => {
        vi.useRealTimers();
      });

      const { handleChange } = renderInputNumber({ defaultValue: 1 });
      const button = screen.getByRole("button", { name: "+" });

      fireEvent.pointerDown(button);
      release(button);
      vi.advanceTimersByTime(5000);
      fireEvent.click(button);

      expect(handleChange.mock.calls).toEqual([[2], [3]]);
    });
  });

  describe("a step button that has nothing to do", () => {
    test("keeps the focus at a bound, and says that it is off", async () => {
      const { handleChange, user } = renderInputNumber({ defaultValue: 4, max: 5 });
      const button = screen.getByRole("button", { name: "+" });

      button.focus();
      await user.keyboard("{Enter} {Enter}");

      expect(button).toHaveFocus();
      expect(button).toHaveAttribute("aria-disabled", "true");
      expect(handleChange.mock.calls).toEqual([[5]]);
      // The other one must stay usable, so that the value is never stuck at the bound.
      expect(screen.getByRole("button", { name: "-" })).toHaveAttribute("aria-disabled", "false");
    });

    test.each([
      ["at its bound", { defaultValue: 5, max: 5 }],
      ["past its bound", { defaultValue: 9, max: 5 }],
      ["in a field that is only read", { defaultValue: 1, readOnly: true }],
    ])("does nothing %s, by mouse, by finger, by key, or by a `click` alone", (_, props) => {
      vi.useFakeTimers();
      onTestFinished(() => {
        vi.useRealTimers();
      });

      const { handleChange } = renderInputNumber(props);
      const button = screen.getByRole("button", { name: "+" });

      for (const pointerType of ["mouse", "touch"]) {
        fireEvent.pointerDown(button, { pointerType });
        act(() => {
          vi.advanceTimersByTime(2000);
        });
        fireEvent.pointerUp(button, { pointerType });
      }

      fireEvent.keyDown(button, { key: "Enter" });
      vi.advanceTimersByTime(2000);
      fireEvent.click(button);

      expect(button).toHaveAttribute("aria-disabled", "true");
      expect(handleChange).not.toHaveBeenCalled();
    });

    test("does nothing in a disabled `fieldset`, where a browser still sends it the press", () => {
      const handleChange = vi.fn<(value?: number) => void>();

      render(
        <fieldset disabled>
          <InputNumber defaultValue={1} onChange={handleChange}>
            <InputNumberField />
            <InputNumberIncrementButton>+</InputNumberIncrementButton>
          </InputNumber>
        </fieldset>,
      );

      fireEvent.pointerDown(screen.getByRole("button"));
      fireEvent.pointerUp(screen.getByRole("button"));

      expect(screen.getByRole("spinbutton")).toHaveValue("1");
      expect(handleChange).not.toHaveBeenCalled();
    });

    test("steps from a number that someone has just typed", async () => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 5, max: 5 });

      await user.clear(field);
      await user.type(field, "1");
      await user.click(screen.getByRole("button", { name: "+" }));

      expect(field).toHaveValue("2");
      expect(handleChange.mock.calls).toEqual([[2]]);
    });
  });

  describe.each(["touch", "pen"])("a press on a step button by %s", (pointerType) => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    const rest = (milliseconds: number): void => {
      act(() => {
        vi.advanceTimersByTime(milliseconds);
      });
    };

    test("steps as it ends in a `click`, and not before", () => {
      const { handleChange } = renderInputNumber({ defaultValue: 1 });
      const button = screen.getByRole("button", { name: "+" });

      fireEvent.pointerDown(button, { pointerType });
      rest(200);
      fireEvent.pointerUp(button, { pointerType });

      expect(handleChange).not.toHaveBeenCalled();

      fireEvent.click(button);

      expect(handleChange.mock.calls).toEqual([[2]]);
    });

    test("leaves the number alone when the browser takes it to scroll the page", () => {
      const { handleChange } = renderInputNumber({ defaultValue: 1 });
      const button = screen.getByRole("button", { name: "+" });

      fireEvent.pointerDown(button, { pointerType });
      rest(200);
      fireEvent.pointerCancel(button, { pointerType });
      rest(2000);

      expect(handleChange).not.toHaveBeenCalled();
    });

    test("counts while it is held, and not once more as it ends", () => {
      const { handleChange } = renderInputNumber({ defaultValue: 1 });
      const button = screen.getByRole("button", { name: "+" });

      fireEvent.pointerDown(button, { pointerType });
      rest(700);
      fireEvent.pointerUp(button, { pointerType });
      fireEvent.click(button);
      rest(2000);

      expect(handleChange.mock.calls).toEqual([[2], [3], [4]]);
    });
  });

  describe("the focus beside a step button", () => {
    test("passes from the field to what comes after the buttons", async () => {
      const user = userEvent.setup();

      render(
        <>
          <InputNumber defaultValue={1}>
            <InputNumberDecrementButton>-</InputNumberDecrementButton>
            <InputNumberField />
            <InputNumberIncrementButton>+</InputNumberIncrementButton>
          </InputNumber>
          <button type="button">Save</button>
        </>,
      );

      await user.tab();

      expect(screen.getByRole("spinbutton")).toHaveFocus();

      await user.tab();

      expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
    });

    test("goes to the button too when the app gives it a `tabIndex`", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber defaultValue={1}>
          <InputNumberField />
          <InputNumberIncrementButton tabIndex={0}>+</InputNumberIncrementButton>
        </InputNumber>,
      );

      await user.tab();
      await user.tab();

      expect(screen.getByRole("button")).toHaveFocus();
    });

    test("is in the field after a press by mouse, so that the keys go on from the step", async () => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 1 });

      await user.click(screen.getByRole("button", { name: "+" }));

      expect(field).toHaveFocus();

      await user.keyboard("{ArrowUp}{End}5{Enter}");

      expect(handleChange.mock.calls).toEqual([[2], [3], [35]]);
    });

    test("leaves another field with what was typed there, also when the app keeps both in one object", async () => {
      const user = userEvent.setup();
      const seen: Array<{ adults?: number | undefined; children?: number | undefined }> = [];

      function App(): JSX.Element {
        const [booking, setBooking] = useState<(typeof seen)[number]>({ adults: 1, children: 1 });

        seen.push(booking);

        return (
          <>
            <InputNumber
              value={booking.adults}
              onChange={(adults) => {
                setBooking({ ...booking, adults });
              }}
            >
              <InputNumberField aria-label="Adults" />
            </InputNumber>
            <InputNumber
              value={booking.children}
              onChange={(children) => {
                setBooking({ ...booking, children });
              }}
            >
              <InputNumberField aria-label="Children" />
              <InputNumberIncrementButton>+</InputNumberIncrementButton>
            </InputNumber>
          </>
        );
      }

      render(<App />);
      await user.type(screen.getByRole("spinbutton", { name: "Adults" }), "2");
      await user.click(screen.getByRole("button"));

      expect(seen.at(-1)).toEqual({ adults: 12, children: 2 });
    });

    test("stays where it is when the app prevents the press", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber defaultValue={1}>
          <InputNumberField />
          <InputNumberIncrementButton
            onPointerDown={(event) => {
              event.preventDefault();
            }}
          >
            +
          </InputNumberIncrementButton>
        </InputNumber>,
      );

      await user.click(screen.getByRole("button"));

      expect(screen.getByRole("spinbutton")).not.toHaveFocus();
    });

    test("does not go to the field with a tap, which would open the on-screen keyboard", async () => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 1 });

      await user.pointer({ keys: "[TouchA]", target: screen.getByRole("button", { name: "+" }) });

      expect(handleChange.mock.calls).toEqual([[2]]);
      expect(field).not.toHaveFocus();
    });

    test("does not leave the field with a tap, which would close the on-screen keyboard", async () => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 1 });
      const handleBlur = vi.fn<() => void>();

      field.addEventListener("blur", handleBlur);
      await user.click(field);
      await user.pointer({ keys: "[TouchA]", target: screen.getByRole("button", { name: "+" }) });

      expect(handleChange.mock.calls).toEqual([[2]]);
      expect(field).toHaveFocus();
      expect(handleBlur).not.toHaveBeenCalled();
    });
  });

  describe("what a form gets", () => {
    const getForm = (): HTMLFormElement => screen.getByRole<HTMLFormElement>("form");

    test.each([
      ["an amount", { defaultValue: 1249.5, formatOptions: USD }, "$1,249.50", "1249.5"],
      ["a number of another language", { defaultValue: 1249.5, locale: "de-DE" }, "1.249,5", "1249.5"],
      ["a percentage", { defaultValue: 0.125, formatOptions: PERCENT }, "13%", "0.125"],
      ["no number", {}, "", ""],
    ] satisfies Array<[string, InputNumberProps, string, string]>)(
      "is the number itself for %s",
      (_, props, text, sent) => {
        render(
          <form aria-label="Order">
            <InputNumber locale="en-US" {...props} name="amount">
              <InputNumberField />
            </InputNumber>
          </form>,
        );

        expect(screen.getByRole("spinbutton")).toHaveValue(text);
        expect(gatherFormData(getForm())).toEqual([["amount", sent]]);
      },
    );

    test.each([
      ["as it will be read", "10,99", "10.99"],
      ["no higher than the maximum", "2500", "2000"],
      ["as none, once the field is empty", "{Backspace}", ""],
    ])("is a number that someone still types, %s", async (_, keys, sent) => {
      const user = userEvent.setup();
      const handleChange = vi.fn<(value?: number) => void>();

      render(
        <form aria-label="Order">
          <InputNumber
            defaultValue={1249.5}
            formatOptions={USD}
            locale="en-US"
            max={2000}
            name="amount"
            onChange={handleChange}
          >
            <InputNumberField />
          </InputNumber>
        </form>,
      );

      await user.tripleClick(screen.getByRole("spinbutton"));
      await user.keyboard(keys);

      expect(gatherFormData(getForm())).toEqual([["amount", sent]]);
      expect(handleChange).not.toHaveBeenCalled();
    });

    test("keeps its place among the other fields", () => {
      render(
        <form aria-label="Order">
          <input readOnly name="item" value="Chair" />
          <InputNumber defaultValue={1500} locale="en-US" name="quantity">
            <InputNumberField />
          </InputNumber>
          <input readOnly name="note" value="1,500" />
        </form>,
      );

      expect(gatherFormData(getForm())).toEqual([
        ["item", "Chair"],
        ["quantity", "1500"],
        ["note", "1,500"],
      ]);
    });

    test("keeps its place in rows whose fields share their names", () => {
      render(
        <form aria-label="Order">
          {[1500, 2500].map((quantity) => (
            <div key={quantity}>
              <input readOnly name="item" value={`Item ${String(quantity)}`} />
              <InputNumber defaultValue={quantity} locale="en-US" name="quantity">
                <InputNumberField />
              </InputNumber>
            </div>
          ))}
        </form>,
      );

      expect(gatherFormData(getForm())).toEqual([
        ["item", "Item 1500"],
        ["quantity", "1500"],
        ["item", "Item 2500"],
        ["quantity", "2500"],
      ]);
    });

    test("is nothing from a field that is disabled", () => {
      render(
        <form aria-label="Order">
          <InputNumber disabled defaultValue={1500} locale="en-US" name="quantity">
            <InputNumberField />
          </InputNumber>
        </form>,
      );

      expect(gatherFormData(getForm())).toEqual([]);
    });

    test("is the number of a field that comes later", () => {
      const renderRow = (isEdited: boolean): JSX.Element => (
        <form aria-label="Order">
          <InputNumber defaultValue={1500} locale="en-US" name="quantity">
            {isEdited ? <InputNumberField /> : "1,500"}
          </InputNumber>
        </form>
      );
      const { rerender } = render(renderRow(false));

      rerender(renderRow(true));

      expect(gatherFormData(getForm())).toEqual([["quantity", "1500"]]);
    });

    test("is the text when the field has the name", () => {
      render(
        <form aria-label="Order">
          <InputNumber defaultValue={1249.5} formatOptions={USD} locale="en-US">
            <InputNumberField name="amount" />
          </InputNumber>
        </form>,
      );

      expect(gatherFormData(getForm())).toEqual([["amount", "$1,249.50"]]);
    });
  });

  describe("a form reset", () => {
    /** A field between its buttons, in a form that asks the app before a reset. */
    function ResetForm({ onReset, ...props }: InputNumberProps & Pick<ComponentProps<"form">, "onReset">): ReactNode {
      return (
        <form aria-label="Order" onReset={onReset}>
          <InputNumber locale="en-US" {...props}>
            <InputNumberField />
            <InputNumberIncrementButton>+</InputNumberIncrementButton>
          </InputNumber>
          <button type="reset">Reset</button>
        </form>
      );
    }

    test("that the app prevents leaves the number and calls nothing", async () => {
      const handleChange = vi.fn<(value?: number) => void>();
      const user = userEvent.setup();

      render(
        <ResetForm
          defaultValue={2}
          onChange={handleChange}
          onReset={(event) => {
            event.preventDefault();
          }}
        />,
      );
      await user.click(screen.getByRole("button", { name: "+" }));
      await user.click(screen.getByRole("button", { name: "Reset" }));

      expect(screen.getByRole("spinbutton")).toHaveValue("3");
      expect(handleChange.mock.calls).toEqual([[3]]);
    });

    test("that the app keeps to itself still goes back to the default", async () => {
      const handleChange = vi.fn<(value?: number) => void>();
      const user = userEvent.setup();

      render(
        <ResetForm
          defaultValue={2}
          onChange={handleChange}
          onReset={(event) => {
            event.stopPropagation();
          }}
        />,
      );
      await user.click(screen.getByRole("button", { name: "+" }));
      await user.click(screen.getByRole("button", { name: "Reset" }));

      await waitFor(() => {
        expect(handleChange.mock.calls).toEqual([[3], [2]]);
      });
      expect(screen.getByRole("spinbutton")).toHaveValue("2");
    });

    test("by a script goes back to the default in a field that has the focus", async () => {
      const user = userEvent.setup();

      render(<ResetForm defaultValue={2} />);

      const field = screen.getByRole("spinbutton");

      await user.clear(field);
      await user.type(field, "9{Enter}");
      act(() => screen.getByRole<HTMLFormElement>("form").reset());

      expect(field).toHaveFocus();
      expect(field).toHaveValue("2");
      expect(field).toHaveAttribute("aria-valuenow", "2");
    });

    test.each([
      ["sets another one", 7, "7"],
      ["leaves it", undefined, "5"],
    ])("is the app's to answer when it holds the number, and %s", async (_, answer, text) => {
      const handleChange = vi.fn<(value?: number) => void>();
      const user = userEvent.setup();

      function App(): ReactNode {
        const [value, setValue] = useState<number | undefined>(5);

        return (
          <ResetForm
            value={value}
            onChange={(nextValue) => {
              handleChange(nextValue);
              setValue(nextValue);
            }}
            onReset={() => {
              if (answer !== undefined) {
                setValue(answer);
              }
            }}
          />
        );
      }

      render(<App />);

      const field = screen.getByRole("spinbutton");

      await user.type(field, "{Backspace}1");
      act(() => screen.getByRole<HTMLFormElement>("form").reset());
      await user.tab();

      expect(field).toHaveValue(text);
      expect(handleChange).not.toHaveBeenCalled();
    });
  });

  describe("a number that the app holds", () => {
    test("is announced as none once the app has none again", async () => {
      const { field, handleChange, user } = renderHeldInputNumber(5, takeIt);

      await user.clear(field);
      await user.tab();
      await user.type(field, "7");
      await user.tab();

      expect(field).toHaveAttribute("aria-valuenow", "7");

      await user.clear(field);
      await user.tab();

      expect(field).toHaveValue("");
      expect(field).not.toHaveAttribute("aria-valuenow");
      expect(field).not.toHaveAttribute("aria-valuetext");
      expect(handleChange.mock.calls).toEqual([[undefined], [7], [undefined]]);
    });

    test("can be none from the start", async () => {
      const { field, user } = renderHeldInputNumber(undefined, takeIt);

      await user.type(field, "7");
      await user.tab();
      await user.clear(field);
      await user.tab();

      expect(field).not.toHaveAttribute("aria-valuenow");

      await user.type(field, "8");
      await user.tab();

      expect(field).toHaveValue("8");
      expect(field).toHaveAttribute("aria-valuenow", "8");
    });

    test.each([
      ["on Enter", "{Enter}"],
      ["when the focus leaves", "{Tab}"],
    ])("comes back %s after the app refused what was typed, each time", async (_, key) => {
      const { field, handleChange, user } = renderHeldInputNumber(5, () => {});

      for (let time = 0; time < 2; time++) {
        await user.clear(field);
        await user.type(field, `9${key}`);

        expect(field).toHaveValue("5");
        expect(field).toHaveAttribute("aria-valuenow", "5");
      }

      expect(handleChange.mock.calls).toEqual([[9], [9]]);
    });

    test("is where a step goes on from after the app refused one", async () => {
      const { field, handleChange, user } = renderHeldInputNumber(5, () => {});

      await user.clear(field);
      await user.type(field, "9{Enter}{ArrowUp}{ArrowUp}{ArrowDown}");

      expect(field).toHaveValue("5");
      expect(handleChange.mock.calls).toEqual([[9], [6], [6], [4]]);
    });

    test("is shown when the app makes another number of the typed one, each time", async () => {
      const { field, user } = renderHeldInputNumber(5, (nextValue = 0, setValue) => {
        setValue(Math.min(nextValue, 10));
      });

      for (const typed of ["40", "50"]) {
        await user.clear(field);
        await user.type(field, typed);
        await user.tab();

        expect(field).toHaveValue("10");
        expect(field).toHaveAttribute("aria-valuenow", "10");
      }
    });

    test("is none when the app makes none of the typed one", async () => {
      const { field, user } = renderHeldInputNumber(5, (nextValue, setValue) => {
        setValue(nextValue === 0 ? undefined : nextValue);
      });

      await user.clear(field);
      await user.type(field, "0");
      await user.tab();

      expect(field).toHaveValue("");
      expect(field).not.toHaveAttribute("aria-valuenow");
    });

    test("is shown until the app answers", async () => {
      const answers: Array<() => void> = [];
      const { field, user } = renderHeldInputNumber(5, (nextValue, setValue) => {
        answers.push(() => {
          setValue(nextValue);
        });
      });

      await user.clear(field);
      await user.type(field, "9");
      await user.tab();

      expect(field).toHaveValue("5");

      act(() => answers.at(-1)?.());

      expect(field).toHaveValue("9");
      expect(field).toHaveAttribute("aria-valuenow", "9");
    });

    test("is where each step of a held button goes on from", () => {
      vi.useFakeTimers();
      onTestFinished(() => {
        vi.useRealTimers();
      });

      // As the hours of a day, which start again after the last.
      const { handleChange } = renderHeldInputNumber(22, (nextValue = 0, setValue) => {
        setValue(nextValue % 24);
      });

      fireEvent.pointerDown(screen.getByRole("button", { name: "+" }));

      // The app answers one step before the next one comes.
      for (let time = 0; time < 2500; time += 100) {
        act(() => {
          vi.advanceTimersByTime(100);
        });
      }

      expect(handleChange.mock.calls.flat()).toEqual([23, 24, ...Array.from({ length: 23 }, (_, index) => index + 1)]);
    });
  });

  describe("a number that someone types", () => {
    test.each([
      ["with a decimal comma", { locale: "en-US" }, "1,5", "1.5", 1.5],
      ["with a decimal comma, as an amount", { formatOptions: USD, locale: "en-US" }, "10,99", "$10.99", 10.99],
      ["with a decimal point", { locale: "vi-VN" }, "1.5", "1,5", 1.5],
      ["with three decimals after a zero", { locale: "de-DE" }, "0.125", "0,125", 0.125],
      ["with points between its groups", { locale: "en-US" }, "1.500.000", "1,500,000", 1_500_000],
      ["in the language of the field", { locale: "en-US" }, "1,500", "1,500", 1500],
      ["with more decimals than an amount has", { formatOptions: USD, locale: "en-US" }, "10.005", "$10.01", 10.01],
      ["with more decimals than the format allows", { formatOptions: PERCENT, locale: "en-US" }, "12.5", "13%", 0.13],
      [
        "with decimals, as a percentage",
        { formatOptions: { style: "percent" }, locale: "en-US" },
        "12.5",
        "12.5%",
        0.125,
      ],
      [
        "with a comma, as money without cents",
        { formatOptions: VND, locale: "vi-VN" },
        "25,000",
        "25.000\u00A0₫",
        25_000,
      ],
      ["with many decimals, in a field without a format", { locale: "en-US" }, "10.762622", "10.762622", 10.762622],
      ["over the maximum", { locale: "en-US", max: 5 }, "7,5", "5", 5],
    ] satisfies Array<[string, InputNumberProps, string, string, number]>)(
      "%s is the one that the field shows and the app gets",
      async (_, props, typed, text, number) => {
        const { field, handleChange, user } = renderInputNumber(props);

        await user.type(field, typed);
        await user.tab();

        expect(field).toHaveValue(text);
        expect(field).toHaveAttribute("aria-valuenow", String(number));
        expect(handleChange.mock.calls).toEqual([[number]]);
      },
    );

    test.each([
      ["typed over it", "{Control>}a{/Control}10,99", 10.99],
      ["typed as its new cents", "{End}{Backspace}{Backspace}{Backspace},75", 1249.75],
    ])("in an amount with a group is read as it is %s", async (_, keys, number) => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 1249.5, formatOptions: USD });

      await user.click(field);
      await user.keyboard(keys);
      await user.tab();

      expect(handleChange.mock.calls).toEqual([[number]]);
    });

    test("in one piece over an amount with a group is read as it is pasted", async () => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 1249.5, formatOptions: USD });

      await user.tripleClick(field);
      await user.paste("10,99");
      await user.tab();

      expect(handleChange.mock.calls).toEqual([[10.99]]);
    });

    test("behind the zero that a field starts with keeps its groups", async () => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 0 });

      await user.click(field);
      await user.keyboard("{End}1,500");
      await user.tab();

      expect(field).toHaveValue("1,500");
      expect(handleChange.mock.calls).toEqual([[1500]]);
    });

    test("with a group loses the last digit and no more when someone deletes it", async () => {
      const { field, handleChange, user } = renderInputNumber({});

      await user.type(field, "12,500{Backspace}");
      await user.tab();

      expect(field).toHaveValue("1,250");
      expect(handleChange.mock.calls).toEqual([[1250]]);
    });

    test("into what is left of an amount keeps its groups", async () => {
      const { field, handleChange, user } = renderInputNumber({ defaultValue: 1249 });

      await user.click(field);
      await user.keyboard("{End}{Backspace}{Backspace}");

      expect(field).toHaveValue("1,2");

      await user.tab();

      expect(field).toHaveValue("12");
      expect(handleChange.mock.calls).toEqual([[12]]);
    });

    test("keeps its groups when a browser reports a deletion, which has no data", () => {
      const { field, handleChange } = renderInputNumber({ defaultValue: 1249 });

      fireEvent.input(field, { data: null, inputType: "deleteContentBackward", target: { value: "1,24" } });

      expect(handleChange.mock.calls).toEqual([[124]]);
    });

    test("is where the next step goes on from", async () => {
      const { field, handleChange, user } = renderInputNumber({ formatOptions: USD });

      await user.type(field, "1,499{ArrowUp}");
      await user.type(field, "{Control>}a{/Control}1,5{ArrowUp}");

      expect(field).toHaveValue("$2.50");
      expect(handleChange.mock.calls).toEqual([[1500], [2.5]]);
    });

    test("can be below zero only where the lowest number is, for the keyboard of a phone", () => {
      const { field } = renderInputNumber({ min: -30 });

      expect(field).toHaveAttribute("inputmode", "text");

      cleanup();

      expect(renderInputNumber({ min: 0 }).field).toHaveAttribute("inputmode", "decimal");
    });
  });

  describe("a text that no one is there to leave", () => {
    const renderOnServer = (handleChange: (value?: number) => void): { hydrate: () => void } => {
      const inputNumber = (
        <InputNumber defaultValue={5} locale="en-US" onChange={handleChange}>
          <InputNumberField />
        </InputNumber>
      );
      const container = document.body.appendChild(document.createElement("div"));

      container.innerHTML = renderToString(inputNumber);

      return {
        hydrate: () => {
          render(inputNumber, { container, hydrate: true });
        },
      };
    };

    test("is taken when it was typed before the page came to life", async () => {
      const handleChange = vi.fn<(value?: number) => void>();
      const user = userEvent.setup();
      const { hydrate } = renderOnServer(handleChange);
      const field = screen.getByRole("spinbutton");

      await user.clear(field);
      await user.type(field, "42");
      await user.tab();
      hydrate();

      expect(field).toHaveValue("42");
      expect(field).toHaveAttribute("aria-valuenow", "42");
      expect(handleChange.mock.calls).toEqual([[42]]);
    });

    test.each([
      [
        "before the page came to life",
        async (user, field, hydrate) => {
          await user.type(field, "1,5");
          await user.tab();
          hydrate();
        },
      ],
      [
        "while the page came to life",
        async (user, field, hydrate) => {
          await user.type(field, "1,");
          hydrate();
          await user.type(field, "5");
          await user.tab();
        },
      ],
      [
        "and leaves once the page has come to life",
        async (user, field, hydrate) => {
          await user.type(field, "1,5");
          hydrate();
          await user.tab();
        },
      ],
    ] satisfies Array<[string, (user: UserEvent, field: HTMLElement, hydrate: () => void) => Promise<void>]>)(
      "is read with the separator that someone typed %s",
      async (_, type) => {
        const handleChange = vi.fn<(value?: number) => void>();
        const user = userEvent.setup();
        const { hydrate } = renderOnServer(handleChange);
        const field = screen.getByRole("spinbutton");

        await user.clear(field);
        await type(user, field, hydrate);

        expect(field).toHaveValue("1.5");
        expect(handleChange.mock.calls).toEqual([[1.5]]);
      },
    );

    test("waits while someone still types it as the page comes to life", async () => {
      const handleChange = vi.fn<(value?: number) => void>();
      const user = userEvent.setup();
      const { hydrate } = renderOnServer(handleChange);
      const field = screen.getByRole("spinbutton");

      await user.clear(field);
      await user.type(field, "4");
      hydrate();

      expect(field).toHaveValue("4");
      expect(handleChange).not.toHaveBeenCalled();

      await user.type(field, "2");
      await user.tab();

      expect(field).toHaveValue("42");
      expect(handleChange.mock.calls).toEqual([[42]]);
    });

    test("is left alone when it is the one the server wrote", () => {
      const handleChange = vi.fn<(value?: number) => void>();
      const { hydrate } = renderOnServer(handleChange);

      hydrate();

      expect(screen.getByRole("spinbutton")).toHaveValue("5");
      expect(handleChange).not.toHaveBeenCalled();
    });

    test("is taken when a browser fills it in", () => {
      const { field, handleChange } = renderInputNumber({ defaultValue: 1 });

      fireEvent.input(field, { target: { value: "42" } });

      expect(field).toHaveAttribute("aria-valuenow", "42");
      expect(handleChange.mock.calls).toEqual([[42]]);
    });

    test("is not that of a field with the focus in a shadow root", () => {
      const handleChange = vi.fn<(value?: number) => void>();
      const host = document.body.appendChild(document.createElement("div"));
      const container = host.attachShadow({ mode: "open" }).appendChild(document.createElement("div"));

      onTestFinished(() => {
        host.remove();
      });
      render(
        <InputNumber defaultValue={1} locale="en-US" onChange={handleChange}>
          <InputNumberField />
        </InputNumber>,
        { container },
      );

      const field = within(container).getByRole("spinbutton");

      act(() => {
        field.focus();
      });
      fireEvent.input(field, { target: { value: "4" } });

      expect(handleChange).not.toHaveBeenCalled();
    });
  });

  describe("what the form of the field hears", () => {
    const handleFormChange = vi.fn<(text: FormDataEntryValue | null) => void>();

    beforeEach(() => {
      handleFormChange.mockClear();
    });

    /** A field in a form, with what the app does with each number, and a function for the app to set one itself. */
    function renderInForm(answer: (value: number | undefined, set: (value?: number) => void) => void): {
      field: HTMLInputElement;
      setNumber: (value?: number) => void;
      user: UserEvent;
    } {
      let setNumber: (value?: number) => void = () => {};

      function App(): JSX.Element {
        const [value, setValue] = useState<number | undefined>(3);

        setNumber = setValue;

        return (
          <form
            onChange={({ currentTarget }) => {
              handleFormChange(new FormData(currentTarget).get("amount"));
            }}
          >
            <InputNumber
              locale="en-US"
              value={value}
              onChange={(next) => {
                answer(next, setValue);
              }}
            >
              <InputNumberField name="amount" />
              <InputNumberIncrementButton>+</InputNumberIncrementButton>
            </InputNumber>
          </form>
        );
      }

      render(<App />);

      return {
        field: screen.getByRole<HTMLInputElement>("spinbutton"),
        setNumber: (value) => {
          act(() => {
            setNumber(value);
          });
        },
        user: userEvent.setup(),
      };
    }

    test("is each step, by a key or a button", async () => {
      const { field, user } = renderInForm((value, set) => set(value));

      await user.type(field, "{ArrowUp}");
      await user.click(screen.getByRole("button", { name: "+" }));

      expect(handleFormChange.mock.calls).toStrictEqual([["4"], ["5"]]);
    });

    test("is the text that a typed number becomes", async () => {
      const { field, user } = renderInForm((value, set) => set(value));

      await user.type(field, "000");
      await user.tab();

      expect(handleFormChange.mock.calls).toStrictEqual([["30"], ["300"], ["3000"], ["3,000"]]);
    });

    test("is what the app makes of a step", async () => {
      const { field, user } = renderInForm((_, set) => set(10));

      await user.type(field, "{ArrowUp}");

      expect(handleFormChange.mock.calls).toStrictEqual([["10"]]);
    });

    test("is an answer of the app that comes later, and what the field shows until then", async () => {
      const { field, setNumber, user } = renderInForm(() => {});

      await user.type(field, "7");
      await user.tab();
      setNumber(37);

      expect(handleFormChange.mock.calls).toStrictEqual([["37"], ["3"], ["37"]]);
    });

    test("is nothing that the app sets by itself, before and after a change of someone", async () => {
      const { field, setNumber, user } = renderInForm((value, set) => set(value));

      setNumber(4);
      await user.type(field, "2");
      await user.tab();
      setNumber(50);

      expect(field).toHaveValue("50");
      expect(handleFormChange.mock.calls).toStrictEqual([["42"]]);
    });

    test("is a typed text once, also after a step that the app refused", async () => {
      const { field, user } = renderInForm((value, set) => {
        if (value !== 4) {
          set(value);
        }
      });

      await user.type(field, "{ArrowUp}7");
      await user.tab();

      expect(handleFormChange.mock.calls).toStrictEqual([["37"]]);
    });

    test("is a text from the browser once, as the field writes it", () => {
      const { field } = renderInForm((value, set) => set(value));

      fireEvent.input(field, { target: { value: "1234" } });

      expect(handleFormChange.mock.calls).toStrictEqual([["1,234"]]);
    });

    test("is nothing of a text that was typed before the page came to life", async () => {
      const user = userEvent.setup();
      const form = (
        <form onChange={() => handleFormChange("a text")}>
          <InputNumber defaultValue={3} locale="en-US">
            <InputNumberField name="amount" />
          </InputNumber>
        </form>
      );
      const container = document.body.appendChild(document.createElement("div"));

      container.innerHTML = renderToString(form);
      await user.type(screen.getByRole("spinbutton"), "000");
      await user.tab();
      render(form, { container, hydrate: true });

      expect(screen.getByRole("spinbutton")).toHaveValue("3,000");
      expect(handleFormChange).not.toHaveBeenCalled();
    });

    test("is nothing when the app refuses a step", async () => {
      const { field, user } = renderInForm(() => {});

      await user.type(field, "{ArrowUp}");

      expect(field).toHaveValue("3");
      expect(handleFormChange).not.toHaveBeenCalled();
    });
  });

  describe("a label around the control", () => {
    const labelled = (
      label: ReactNode,
      { onChange, ref }: { onChange?: (value?: number) => void; ref?: RefObject<HTMLButtonElement | null> } = {},
    ): ReactNode => (
      <label>
        {label}
        <InputNumber defaultValue={5} locale="en-US" {...(onChange && { onChange })}>
          <InputNumberDecrementButton ref={ref}>-</InputNumberDecrementButton>
          <InputNumberField />
          <InputNumberIncrementButton>+</InputNumberIncrementButton>
        </InputNumber>
      </label>
    );

    test("names the field, and a press on its text goes there, not to the button that comes first", async () => {
      const handleChange = vi.fn<(value?: number) => void>();
      const user = userEvent.setup();

      render(labelled("Seats", { onChange: handleChange }));
      await user.click(screen.getByText("Seats"));

      expect(screen.getByRole("spinbutton", { name: /^Seats/ })).toHaveFocus();
      expect(handleChange).not.toHaveBeenCalled();
    });

    test("names the field also when the app has a `ref` of that button", () => {
      const ref = createRef<HTMLButtonElement>();

      render(labelled("Seats", { ref }));

      expect(ref.current).toBe(screen.getByRole("button", { name: "-" }));
      expect(screen.getByRole("spinbutton", { name: /^Seats/ })).toBeInTheDocument();
    });

    test("stays with a control of its own that comes first", () => {
      render(labelled(<input aria-label="Limit" type="checkbox" />));

      const checkbox = screen.getByRole<HTMLInputElement>("checkbox");

      expect(checkbox.labels).toHaveLength(1);
    });

    test("keeps a target that the app gives it later", () => {
      const label = (children: ReactNode, htmlFor?: string): ReactNode => (
        <label htmlFor={htmlFor}>
          Seats
          {children}
        </label>
      );
      const inputNumber = (
        <InputNumber defaultValue={5} locale="en-US">
          <InputNumberDecrementButton>-</InputNumberDecrementButton>
          <InputNumberField />
        </InputNumber>
      );
      const { rerender } = render(label(inputNumber));

      rerender(label(inputNumber, "other"));
      rerender(label(null, "other"));

      expect(screen.getByText("Seats")).toHaveAttribute("for", "other");
    });

    test("names what takes the place of the control", () => {
      const { rerender } = render(labelled("Seats"));

      rerender(
        <label>
          Seats
          <input />
        </label>,
      );

      expect(screen.getByRole("textbox", { name: "Seats" })).toBeInTheDocument();
    });
  });

  describe("a turn of the wheel", () => {
    beforeEach(() => {
      // Keeps the moves of a test together: a pause between them has a meaning.
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    const renderFocused = (defaultValue: number): ReturnType<typeof renderInputNumber> => {
      const inputNumber = renderInputNumber({ defaultValue });

      act(() => {
        inputNumber.field.focus();
      });

      return inputNumber;
    };

    test("is a step by its distance, not for each move of a slow trackpad", () => {
      const { field, handleChange } = renderFocused(5);

      for (let move = 0; move < 20; move++) {
        fireEvent.wheel(field, { deltaY: -4 });
      }

      expect(handleChange.mock.calls).toEqual([[6]]);
    });

    test("keeps the page still while it is less than a step", () => {
      const { field, handleChange } = renderFocused(5);

      expect(fireEvent.wheel(field, { deltaY: -1 })).toBe(false);
      expect(handleChange).not.toHaveBeenCalled();
    });

    test("is left to the browser once the browser scrolls with it", () => {
      const { field, handleChange } = renderFocused(5);

      fireEvent.wheel(field, { cancelable: false, deltaY: -100 });

      expect(handleChange).not.toHaveBeenCalled();
    });

    test("counts in lines where the browser does", () => {
      const { field, handleChange } = renderFocused(5);

      fireEvent.wheel(field, { deltaMode: WheelEvent.DOM_DELTA_LINE, deltaY: -3 });
      fireEvent.wheel(field, { deltaMode: WheelEvent.DOM_DELTA_LINE, deltaY: -3 });

      expect(handleChange.mock.calls).toEqual([[6], [7]]);
    });
  });

  describe("what a caller gives a part", () => {
    const renderStepButton = (
      props: ComponentProps<typeof InputNumberIncrementButton>,
    ): { button: HTMLElement; field: HTMLElement; handleChange: Mock<(value?: number) => void> } => {
      const handleChange = vi.fn<(value?: number) => void>();

      render(
        <InputNumber defaultValue={1} locale="en-US" onChange={handleChange}>
          <InputNumberField />
          <InputNumberIncrementButton {...props}>+</InputNumberIncrementButton>
        </InputNumber>,
      );

      return { button: screen.getByRole("button"), field: screen.getByRole("spinbutton"), handleChange };
    };

    test("is a `ref` of the field beside the part's own, which the wheel and a form reset need", async () => {
      const ref = createRef<HTMLInputElement>();
      const user = userEvent.setup();

      render(
        <form aria-label="Order">
          <InputNumber defaultValue={5} locale="en-US">
            <InputNumberField ref={ref} />
          </InputNumber>
        </form>,
      );

      const field = screen.getByRole("spinbutton");

      expect(ref.current).toBe(field);

      await user.click(field);
      fireEvent.wheel(field, { deltaY: -100 });

      expect(field).toHaveValue("6");

      act(() => screen.getByRole<HTMLFormElement>("form").reset());

      expect(field).toHaveValue("5");
    });

    test("is a `ref` of a step button", () => {
      const ref = createRef<HTMLButtonElement>();
      const { button } = renderStepButton({ ref });

      expect(ref.current).toBe(button);
    });

    test("is a handler that runs before the step", async () => {
      const seen: Array<string | null> = [];
      const user = userEvent.setup();
      const { button, field } = renderStepButton({
        onClick: () => seen.push("click"),
        onContextMenu: () => seen.push("contextmenu"),
        onKeyDown: () => seen.push(screen.getByRole("spinbutton").getAttribute("aria-valuenow")),
        onPointerDown: () => seen.push(screen.getByRole("spinbutton").getAttribute("aria-valuenow")),
      });

      await user.click(button);
      button.focus();
      await user.keyboard("{Enter}");

      expect(fireEvent.contextMenu(button)).toBe(false);
      expect(seen).toEqual(["1", "click", "2", "contextmenu"]);
      expect(field).toHaveValue("3");
    });

    test.each([
      ["onPointerDown", (user, button) => user.click(button)],
      ["onPointerDown", (user, button) => user.pointer({ keys: "[TouchA]", target: button })],
      [
        "onKeyDown",
        async (user, button) => {
          button.focus();
          await user.keyboard("{Enter}");
        },
      ],
      [
        "onClick",
        async (_, button) => {
          fireEvent.click(button);
        },
      ],
    ] satisfies Array<[keyof ComponentProps<"button">, (user: UserEvent, button: HTMLElement) => Promise<void>]>)(
      "is an `%s` that stops the step with `preventDefault`",
      async (name, press) => {
        const { button, handleChange } = renderStepButton({
          [name]: (event: Event) => {
            event.preventDefault();
          },
        });

        await press(userEvent.setup(), button);

        expect(handleChange).not.toHaveBeenCalled();
      },
    );

    test.each([
      ["onPointerUp", fireEvent.pointerUp],
      ["onPointerLeave", fireEvent.pointerLeave],
      ["onPointerCancel", fireEvent.pointerCancel],
    ] satisfies Array<[keyof ComponentProps<"button">, (button: HTMLElement) => boolean]>)(
      "is an `%s` that cannot keep a button counting on its own",
      (name, release) => {
        vi.useFakeTimers();
        onTestFinished(() => {
          vi.useRealTimers();
        });

        const { button, handleChange } = renderStepButton({
          [name]: (event: Event) => {
            event.preventDefault();
          },
        });

        fireEvent.pointerDown(button);
        release(button);
        act(() => {
          vi.advanceTimersByTime(1000);
        });

        expect(handleChange.mock.calls).toEqual([[2]]);
      },
    );
  });

  describe("InputNumberItem", () => {
    test("handles direct user input", async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();

      render(
        <InputNumber defaultValue={10} onChange={handleChange}>
          <InputNumberField data-testid="input-item" />
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.clear(input);

      await user.type(input, "42");

      await user.tab();

      expect(input).toHaveValue("42");
      expect(handleChange).toHaveBeenCalledWith(42);
    });

    test("validates and formats on blur", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber defaultValue={5} max={100} min={0}>
          <InputNumberField data-testid="input-item" />
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.clear(input);
      await user.type(input, "200");
      await user.tab();

      expect(input).toHaveValue("100");

      await user.clear(input);
      await user.type(input, "-10");
      await user.tab();

      expect(input).toHaveValue("0");
    });

    test("handles keyboard navigation", async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      render(
        <InputNumber defaultValue={10} max={100} min={0} onChange={handleChange}>
          <InputNumberField data-testid="input-item" />
        </InputNumber>,
      );

      const input = screen.getByTestId("input-item");

      await user.click(input);

      await user.keyboard("{ArrowUp}");
      expect(handleChange).toHaveBeenCalledWith(11);
      expect(input).toHaveValue("11");

      handleChange.mockClear();

      await user.keyboard("{ArrowDown}");
      expect(handleChange).toHaveBeenCalledWith(10);
      expect(input).toHaveValue("10");

      handleChange.mockClear();

      await user.keyboard("{PageUp}");
      expect(handleChange).toHaveBeenCalledWith(100);
      expect(input).toHaveValue("100");

      handleChange.mockClear();

      await user.keyboard("{PageDown}");
      expect(handleChange).toHaveBeenCalledWith(0);
      expect(input).toHaveValue("0");
    });
  });

  describe("InputNumberDecrementButton", () => {
    test("decreases value when clicked", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber defaultValue={10}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
        </InputNumber>,
      );

      const button = screen.getByTestId("decrement-btn");
      const input = screen.getByTestId("input-item");

      await user.click(button);
      expect(input).toHaveValue("9");

      await user.click(button);
      expect(input).toHaveValue("8");
    });

    test("is off at the lowest number, while the other button is not", () => {
      render(
        <InputNumber defaultValue={1} min={1}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      expect(screen.getByTestId("decrement-btn")).toHaveAttribute("aria-disabled", "true");
      // The opposite direction must remain usable so the value is never stuck at the bound.
      expect(screen.getByTestId("increment-btn")).toHaveAttribute("aria-disabled", "false");
    });

    test("supports custom rendering", () => {
      render(
        <InputNumber defaultValue={10}>
          <InputNumberDecrementButton data-testid="decrement-btn">
            <span>Decrease</span>
          </InputNumberDecrementButton>
          <InputNumberField />
        </InputNumber>,
      );

      expect(screen.getByText("Decrease")).toBeInTheDocument();
    });
  });

  describe("InputNumberIncrementButton", () => {
    test("increases value when clicked", async () => {
      const user = userEvent.setup();

      render(
        <InputNumber defaultValue={10}>
          <InputNumberField data-testid="input-item" />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const button = screen.getByTestId("increment-btn");
      const input = screen.getByTestId("input-item");

      await user.click(button);
      expect(input).toHaveValue("11");

      await user.click(button);
      expect(input).toHaveValue("12");
    });

    test("is off at the highest number, while the other button is not", () => {
      render(
        <InputNumber defaultValue={100} max={100}>
          <InputNumberDecrementButton data-testid="decrement-btn">-</InputNumberDecrementButton>
          <InputNumberField />
          <InputNumberIncrementButton data-testid="increment-btn">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      expect(screen.getByTestId("increment-btn")).toHaveAttribute("aria-disabled", "true");
      // The opposite direction must remain usable so the value is never stuck at the bound.
      expect(screen.getByTestId("decrement-btn")).toHaveAttribute("aria-disabled", "false");
    });

    test("supports custom rendering", () => {
      render(
        <InputNumber defaultValue={10}>
          <InputNumberField />
          <InputNumberIncrementButton data-testid="increment-btn">
            <span>Increase</span>
          </InputNumberIncrementButton>
        </InputNumber>,
      );

      expect(screen.getByText("Increase")).toBeInTheDocument();
    });
  });

  describe("InputNumber Integration Tests", () => {
    test("works together as a complete component", async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="number-input" defaultValue={50} max={100} min={0} step={5} onChange={handleChange}>
          <InputNumberDecrementButton data-testid="decrement">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input" />
          <InputNumberIncrementButton data-testid="increment">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input");
      const decrementButton = screen.getByTestId("decrement");
      const incrementButton = screen.getByTestId("increment");

      expect(input).toHaveValue("50");

      await user.click(incrementButton);
      expect(input).toHaveValue("55");
      expect(handleChange).toHaveBeenCalledWith(55);

      await user.click(decrementButton);
      expect(input).toHaveValue("50");
      expect(handleChange).toHaveBeenCalledWith(50);

      await user.clear(input);
      await user.type(input, "75");
      await user.tab();
      expect(handleChange).toHaveBeenCalledWith(75);
      expect(input).toHaveValue("75");

      await user.clear(input);
      await user.type(input, "150");
      expect(input).toHaveValue("150");

      await user.clear(input);
      await user.type(input, "-20");
      expect(input).toHaveValue("-20");
    });

    test("properly applies formatting and locale", () => {
      render(
        <InputNumber
          data-testid="number-input"
          defaultValue={1234.56}
          formatOptions={{ currency: "EUR", style: "currency" }}
          locale="de-DE"
        >
          <InputNumberDecrementButton data-testid="decrement">-</InputNumberDecrementButton>
          <InputNumberField data-testid="input" />
          <InputNumberIncrementButton data-testid="increment">+</InputNumberIncrementButton>
        </InputNumber>,
      );

      const input = screen.getByTestId("input");

      expect(input).toHaveValue("1.234,56\u00A0€");
    });

    test.each([
      ["letters typed with Shift", "{Shift>}A$ {/Shift}7", "7"],
      ["a space", " 7", "7"],
      ["the parentheses of a negative amount", "(7)", "(7)"],
    ])("types only what a number is written with: %s", async (_, keys, value) => {
      const user = userEvent.setup();

      render(
        <InputNumber>
          <InputNumberField data-testid="input" />
        </InputNumber>,
      );
      await user.type(screen.getByTestId("input"), keys);

      expect(screen.getByTestId("input")).toHaveValue(value);
    });

    test("handles invalid user input gracefully", async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      render(
        <InputNumber data-testid="number-input" defaultValue={50} onChange={handleChange}>
          <InputNumberField data-testid="input" />
        </InputNumber>,
      );

      const input = screen.getByTestId("input");

      await user.type(input, "abc");

      expect(handleChange).not.toHaveBeenCalledWith(Number.NaN);

      await user.tab();
      expect(input).toHaveValue("50");
    });
  });
});
