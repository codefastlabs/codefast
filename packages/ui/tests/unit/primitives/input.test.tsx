import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import type { SyntheticEvent } from "react";
import { createRef } from "react";
import { createPortal } from "react-dom";

import { Input, InputField } from "#primitives/input";

function nextFrame(): Promise<number> {
  return new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });
}

describe("input", () => {
  describe("Rendering", () => {
    test("should render Input with InputItem correctly", () => {
      render(
        <Input>
          <InputField placeholder="Enter text" />
        </Input>,
      );

      expect(screen.getByPlaceholderText("Enter text")).toBeInTheDocument();
    });

    test("should render with prefix and suffix", () => {
      render(
        <Input prefix={<div data-testid="prefix">Prefix</div>} suffix={<div data-testid="suffix">Suffix</div>}>
          <InputField />
        </Input>,
      );

      expect(screen.getByTestId("prefix")).toBeInTheDocument();
      expect(screen.getByTestId("suffix")).toBeInTheDocument();
    });

    test("should render loading spinner in prefix position by default", () => {
      render(
        <Input loading spinner={<div data-testid="spinner">Loading...</div>}>
          <InputField />
        </Input>,
      );

      expect(screen.getByTestId("spinner")).toBeInTheDocument();
    });

    test("should render loading spinner in suffix position when specified", () => {
      render(
        <Input
          loading
          loaderPosition="suffix"
          prefix={<div data-testid="prefix">Prefix</div>}
          spinner={<div data-testid="spinner">Loading...</div>}
        >
          <InputField />
        </Input>,
      );

      expect(screen.getByTestId("spinner")).toBeInTheDocument();
      expect(screen.getByTestId("prefix")).toBeInTheDocument();
    });
  });

  describe("Behavior", () => {
    test("focuses the field from its container when the field has a ref of the caller's too", async () => {
      const user = userEvent.setup();
      const field = createRef<HTMLInputElement>();

      render(
        <Input>
          <InputField ref={field} />
        </Input>,
      );

      await user.click(screen.getByRole("presentation"));

      expect(field.current).toHaveFocus();
    });

    test("keeps the focus in the field when its container is pressed", async () => {
      const user = userEvent.setup();
      const onBlur = vi.fn();

      render(
        <Input>
          <InputField onBlur={onBlur} />
        </Input>,
      );

      await user.click(screen.getByRole("textbox"));
      await user.click(screen.getByRole("presentation"));

      expect(screen.getByRole("textbox")).toHaveFocus();
      expect(onBlur).not.toHaveBeenCalled();
    });

    test("focuses the field once a finger is lifted, since it may have come down to scroll", async () => {
      const user = userEvent.setup();

      render(
        <Input prefix="Dollars">
          <InputField />
        </Input>,
      );

      await user.pointer({ keys: "[TouchA>]", target: screen.getByText("Dollars") });
      await nextFrame();

      expect(document.body).toHaveFocus();

      await user.pointer("[/TouchA]");

      expect(screen.getByRole("textbox")).toHaveFocus();
    });

    test("leaves the focus alone for a press in something opened from beside the field", async () => {
      const user = userEvent.setup();

      render(
        <Input prefix={createPortal(<p>Rates of today</p>, document.body)}>
          <InputField />
        </Input>,
      );

      await user.click(screen.getByText("Rates of today"));
      await nextFrame();

      expect(document.body).toHaveFocus();
    });

    test.each(["onMouseDown", "onPointerDown"] as const)(
      "runs the caller's own %s on the container first, which can keep the focus where it is",
      async (name) => {
        const user = userEvent.setup();
        let isPrevented = true;

        render(
          <Input
            {...{
              [name]: (event: SyntheticEvent) => {
                if (isPrevented) {
                  event.preventDefault();
                }
              },
            }}
          >
            <InputField />
          </Input>,
        );

        await user.click(screen.getByRole("presentation"));
        await nextFrame();

        expect(document.body).toHaveFocus();

        isPrevented = false;
        await user.click(screen.getByRole("presentation"));
        await nextFrame();

        expect(screen.getByRole("textbox")).toHaveFocus();
      },
    );

    test("keeps the focus where it is for a prevented press that sends a `mousedown` all the same", () => {
      render(
        <Input
          prefix="Dollars"
          onPointerDown={(event) => {
            event.preventDefault();
          }}
        >
          <InputField />
        </Input>,
      );

      fireEvent.pointerDown(screen.getByText("Dollars"), { pointerType: "touch" });
      fireEvent.mouseDown(screen.getByText("Dollars"));

      expect(document.body).toHaveFocus();
    });

    test("lets a press on the field reach the handlers around it", async () => {
      const user = userEvent.setup();
      const onPointerDown = vi.fn();

      render(
        <div onPointerDown={onPointerDown}>
          <Input>
            <InputField />
          </Input>
        </div>,
      );

      await user.click(screen.getByRole("textbox"));

      expect(onPointerDown).toHaveBeenCalledTimes(1);
    });

    test("should not stop propagation when clicking directly on input", async () => {
      const containerClickHandler = vi.fn();
      const inputClickHandler = vi.fn();
      const user = userEvent.setup();

      render(
        <Input onClick={containerClickHandler}>
          <InputField data-testid="input" onClick={inputClickHandler} />
        </Input>,
      );

      const input = screen.getByTestId("input");

      await user.click(input);

      expect(inputClickHandler).toHaveBeenCalledWith(expect.any(Object));
      expect(containerClickHandler).toHaveBeenCalledWith(expect.any(Object));
    });

    test("opens the picker of a file field when its container is pressed", async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      render(
        <Input>
          <InputField type="file" onClick={onClick} />
        </Input>,
      );

      await user.click(screen.getByRole("presentation"));

      await waitFor(() => {
        expect(onClick).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe("Attributes", () => {
    test("should apply disabled attribute correctly", () => {
      render(
        <Input disabled>
          <InputField data-testid="input" />
        </Input>,
      );

      const container = screen.getByRole("presentation");
      const input = screen.getByTestId("input");

      expect(container).toHaveAttribute("data-disabled", "true");
      expect(input).toBeDisabled();
    });

    test("should apply readOnly attribute correctly", () => {
      render(
        <Input readOnly>
          <InputField data-testid="input" />
        </Input>,
      );

      const container = screen.getByRole("presentation");
      const input = screen.getByTestId("input");

      expect(container).toHaveAttribute("data-readonly", "true");
      expect(input).toHaveAttribute("readonly");
    });

    test("should pass additional props to container div", () => {
      render(
        <Input aria-label="test input" data-testid="container">
          <InputField />
        </Input>,
      );

      const container = screen.getByTestId("container");

      expect(container).toHaveAttribute("aria-label", "test input");
    });

    test("should pass additional props to input element", () => {
      render(
        <Input>
          <InputField data-testid="input" maxLength={10} />
        </Input>,
      );

      const input = screen.getByTestId("input");

      expect(input).toHaveAttribute("maxlength", "10");
    });
  });

  describe("User interactions", () => {
    test("should update value when typing", async () => {
      const user = userEvent.setup();

      render(
        <Input>
          <InputField data-testid="input" />
        </Input>,
      );

      const input = screen.getByTestId("input");

      await user.type(input, "Hello world");

      expect(input).toHaveValue("Hello world");
    });

    test("should not allow typing when disabled", async () => {
      const user = userEvent.setup();

      render(
        <Input disabled>
          <InputField data-testid="input" />
        </Input>,
      );

      const input = screen.getByTestId("input");

      await user.type(input, "Hello world");

      expect(input).toHaveValue("");
    });

    test("should not allow typing when readOnly", async () => {
      const user = userEvent.setup();

      render(
        <Input readOnly>
          <InputField data-testid="input" defaultValue="Initial value" />
        </Input>,
      );

      const input = screen.getByTestId("input");

      await user.type(input, "New value");

      expect(input).toHaveValue("Initial value");
    });
  });

  describe("Accessibility", () => {
    test("should not have accessibility violations", async () => {
      const { container } = render(
        <Input>
          <InputField placeholder="Enter text" />
        </Input>,
      );

      const results = await axe(container);

      expect(results).toHaveNoViolations();
    });

    test("should handle keyboard navigation correctly", async () => {
      const user = userEvent.setup();

      render(
        <div>
          <button data-testid="before" type="button">
            Before
          </button>
          <Input>
            <InputField data-testid="input" />
          </Input>
          <button data-testid="after" type="button">
            After
          </button>
        </div>,
      );

      const beforeButton = screen.getByTestId("before");
      const input = screen.getByTestId("input");
      const afterButton = screen.getByTestId("after");

      beforeButton.focus();
      expect(beforeButton).toHaveFocus();

      await user.tab();
      expect(input).toHaveFocus();

      await user.tab();
      expect(afterButton).toHaveFocus();
    });
  });

  describe("Edge cases", () => {
    test("should handle nested clickable elements correctly", async () => {
      const user = userEvent.setup();
      const linkClickHandler = vi.fn();

      render(
        <Input
          prefix={
            <button data-testid="button" type="button" onClick={linkClickHandler}>
              Click me
            </button>
          }
        >
          <InputField data-testid="input" />
        </Input>,
      );

      const button = screen.getByTestId("button");
      const input = screen.getByTestId("input");

      await user.click(button);

      expect(linkClickHandler).toHaveBeenCalledWith(expect.any(Object));
      expect(input).not.toHaveFocus();
    });

    test("should work without InputItem", () => {
      render(
        <Input data-testid="container">
          <div data-testid="custom-content">Custom content</div>
        </Input>,
      );

      expect(screen.getByTestId("container")).toBeInTheDocument();
      expect(screen.getByTestId("custom-content")).toBeInTheDocument();
    });

    test("should handle multiple InputItems correctly", () => {
      render(
        <Input>
          <InputField data-testid="input1" />
          <InputField data-testid="input2" />
        </Input>,
      );

      expect(screen.getByTestId("input1")).toBeInTheDocument();
      expect(screen.getByTestId("input2")).toBeInTheDocument();
    });

    test("does nothing for a press on a container without a field", async () => {
      const user = userEvent.setup();

      render(<Input />);

      await user.click(screen.getByRole("presentation"));

      expect(document.body).toHaveFocus();
    });
  });
});
