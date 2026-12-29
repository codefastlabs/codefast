import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { JSX, KeyboardEvent, ReactElement, ReactNode } from "react";

import { Checkbox } from "#components/checkbox";
import { CheckboxCards, CheckboxCardsItem } from "#components/checkbox-cards";
import { CheckboxGroup, CheckboxGroupItem } from "#components/checkbox-group";
import { RadioCards, RadioCardsItem } from "#components/radio-cards";
import { RadioGroup, RadioGroupItem } from "#components/radio-group";
import { Slider } from "#components/slider";

const handleSend = vi.fn<(button: string | null | undefined) => void>();

/** A form that says which button sent it. */
function Form({ children }: { readonly children: ReactNode }): JSX.Element {
  return (
    <form
      id="order"
      onSubmit={(event) => {
        event.preventDefault();
        handleSend(event.nativeEvent.submitter?.textContent);
      }}
    >
      {children}
      <button type="button">Close</button>
      <button>Save</button>
      <button>Save as a copy</button>
    </form>
  );
}

function preventEnter(event: Event | KeyboardEvent): void {
  if ("key" in event && event.key === "Enter") {
    event.preventDefault();
  }
}

function focus(role: string, name = "First"): HTMLElement {
  const control = screen.getByRole(role, { name });

  act(() => {
    control.focus();
  });

  return control;
}

describe("sendFormOnEnter", () => {
  beforeEach(() => {
    handleSend.mockClear();
    // Radix measures the thumb of a slider with it, and jsdom has none.
    vi.stubGlobal(
      "ResizeObserver",
      class {
        disconnect(): void {}
        observe(): void {}
        unobserve(): void {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test.each<[string, string, ReactElement]>([
    ["Checkbox", "checkbox", <Checkbox key="checkbox" aria-label="First" />],
    [
      "CheckboxGroupItem",
      "checkbox",
      <CheckboxGroup key="checkbox-group">
        <CheckboxGroupItem aria-label="First" value="first" />
      </CheckboxGroup>,
    ],
    [
      "CheckboxCardsItem",
      "checkbox",
      <CheckboxCards key="checkbox-cards">
        <CheckboxCardsItem value="first">First</CheckboxCardsItem>
      </CheckboxCards>,
    ],
    [
      "RadioGroupItem",
      "radio",
      <RadioGroup key="radio-group">
        <RadioGroupItem aria-label="First" value="first" />
      </RadioGroup>,
    ],
    [
      "RadioCardsItem",
      "radio",
      <RadioCards key="radio-cards">
        <RadioCardsItem value="first">First</RadioCardsItem>
      </RadioCards>,
    ],
    ["Slider", "slider", <Slider key="slider" aria-label="First" />],
  ])("Enter on a %s presses the first button that sends the form, and nothing else", async (_, role, part) => {
    const user = userEvent.setup();

    render(<Form>{part}</Form>);

    const control = focus(role);
    const before = control.outerHTML;
    const handlePress = vi.fn();

    control.addEventListener("click", handlePress);
    await user.keyboard("{Enter}");

    expect(handleSend.mock.calls).toStrictEqual([["Save"]]);
    expect(control.outerHTML).toBe(before);
    expect(handlePress).not.toHaveBeenCalled();
  });

  test("finds the form and its button by their `form`", async () => {
    const user = userEvent.setup();

    render(
      <>
        <Checkbox aria-label="First" form="order" />
        <button form="order">Send</button>
        <Form>{null}</Form>
      </>,
    );
    focus("checkbox");
    await user.keyboard("{Enter}");

    expect(handleSend.mock.calls).toStrictEqual([["Send"]]);
  });

  test("does nothing where no button sends", async () => {
    const user = userEvent.setup();

    render(
      <form onSubmit={() => handleSend("nobody")}>
        <Checkbox aria-label="First" />
        <button type="button">Close</button>
      </form>,
    );

    const control = focus("checkbox");

    await user.keyboard("{Enter}");

    expect(handleSend).not.toHaveBeenCalled();
    expect(control).not.toBeChecked();
  });

  test.each<[string, (onKeyDown: (event: KeyboardEvent) => void) => ReactElement, boolean]>([
    ["on the control", (onKeyDown) => <Checkbox aria-label="First" onKeyDown={onKeyDown} />, false],
    [
      "around it",
      (onKeyDown) => (
        <div role="presentation" onKeyDown={onKeyDown}>
          <Checkbox aria-label="First" />
        </div>
      ),
      false,
    ],
    ["as the browser goes on to press", () => <Checkbox aria-label="First" />, true],
  ])("sends nothing when the app prevents the key %s", async (_, draw, isAtKeyPress) => {
    const user = userEvent.setup();

    const { container } = render(<Form>{draw(isAtKeyPress ? () => {} : preventEnter)}</Form>);

    container.addEventListener("keypress", isAtKeyPress ? preventEnter : () => {});

    const control = focus("checkbox");

    await user.keyboard("{Enter}");

    expect(handleSend).not.toHaveBeenCalled();
    expect(control).not.toBeChecked();
  });

  test("leaves Enter with a key of a shortcut to the app", async () => {
    const user = userEvent.setup();

    render(
      <Form>
        <Checkbox aria-label="First" />
      </Form>,
    );

    const control = focus("checkbox");

    await user.keyboard("{Meta>}{Enter}{/Meta}");

    expect(handleSend).not.toHaveBeenCalled();
    expect(control).not.toBeChecked();
  });

  test("leaves a press that the app makes of the key to the control", async () => {
    const user = userEvent.setup();

    render(
      <Form>
        <Checkbox
          aria-label="First"
          onKeyDown={({ currentTarget, key }) => {
            if (key === "Enter") {
              currentTarget.click();
            }
          }}
        />
      </Form>,
    );

    const control = focus("checkbox");

    await user.keyboard("{Enter}");

    expect(control).toBeChecked();
    expect(handleSend.mock.calls).toStrictEqual([["Save"]]);
  });

  test("presses nothing that the app moves the focus to with the key", async () => {
    const user = userEvent.setup();

    render(
      <Form>
        <Checkbox aria-label="First" onKeyDown={() => screen.getByRole("checkbox", { name: "Second" }).focus()} />
        <Checkbox aria-label="Second" />
      </Form>,
    );
    focus("checkbox");
    await user.keyboard("{Enter}");

    expect(screen.getByRole("checkbox", { name: "Second" })).toHaveFocus();
    expect(screen.getByRole("checkbox", { name: "Second" })).not.toBeChecked();
    expect(handleSend).not.toHaveBeenCalled();
  });

  test("leaves the next Enter in a field alone, after one that the app prevented", async () => {
    const user = userEvent.setup();

    render(
      <Form>
        <div role="presentation" onKeyDown={preventEnter}>
          <Checkbox aria-label="First" />
        </div>
        <textarea aria-label="Note" />
      </Form>,
    );
    focus("checkbox");
    await user.keyboard("{Enter}");
    focus("textbox", "Note");
    await user.keyboard("{Enter}");

    expect(screen.getByRole("textbox", { name: "Note" })).toHaveValue("\n");
  });
});
