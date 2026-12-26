import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, JSX } from "react";

import { RadioCards, RadioCardsItem } from "#components/radio-cards";
import { RadioGroup, RadioGroupItem } from "#components/radio-group";

/** Draws five plans, whose first and last cannot be chosen. */
function PlanGroup(props: ComponentProps<typeof RadioGroup>): JSX.Element {
  return (
    <RadioGroup aria-label="Plan" {...props}>
      <RadioGroupItem disabled aria-label="Trial" value="trial" />
      <RadioGroupItem aria-label="Free" value="free" />
      <RadioGroupItem aria-label="Team" value="team" />
      <RadioGroupItem aria-label="Pro" value="pro" />
      <RadioGroupItem disabled aria-label="Custom" value="custom" />
    </RadioGroup>
  );
}

/** Draws the same plans as cards, one of them with a field of its own. */
function PlanCards(props: ComponentProps<typeof RadioCards>): JSX.Element {
  return (
    <RadioCards aria-label="Plan" {...props}>
      <RadioCardsItem disabled aria-label="Trial" value="trial" />
      <RadioCardsItem aria-label="Free" value="free" />
      <RadioCardsItem aria-label="Team" value="team" />
      <RadioCardsItem aria-label="Pro" value="pro">
        <input aria-label="Seats" defaultValue="12" />
      </RadioCardsItem>
      <RadioCardsItem disabled aria-label="Custom" value="custom" />
    </RadioCards>
  );
}

describe.each([
  ["RadioGroup", PlanGroup],
  ["RadioCards", PlanCards],
])("the keyboard in %s", (_, Plans) => {
  test.each([
    ["{End}", "Pro"],
    ["{PageDown}", "Pro"],
    ["{Home}", "Free"],
    ["{PageUp}", "Free"],
  ])("%s moves the focus to the end it names and checks that item", async (key, name) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(<Plans defaultValue="team" onValueChange={onValueChange} />);
    await user.tab();
    await user.keyboard(key);

    const item = screen.getByRole("radio", { name });

    expect(item).toHaveFocus();
    expect(item).toBeChecked();
    expect(onValueChange.mock.calls).toEqual([[name.toLowerCase()]]);
    expect(screen.getAllByRole("radio").filter((radio) => radio.tabIndex === 0)).toEqual([item]);
  });

  test("End asks the owner of a controlled value once", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(<Plans value="team" onValueChange={onValueChange} />);
    await user.tab();
    await user.keyboard("{End}");

    expect(onValueChange.mock.calls).toEqual([["pro"]]);
    expect(screen.getByRole("radio", { name: "Team" })).toBeChecked();
  });

  test("a key that leaves the focus where it is checks nothing", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(<Plans onValueChange={onValueChange} />);
    await user.tab();
    await user.keyboard("{Home}{Shift>}{End}{/Shift}");

    expect(screen.getByRole("radio", { name: "Free" })).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("keys pressed before their focus moves run still check where the focus ends", async () => {
    const onValueChange = vi.fn();

    render(<Plans defaultValue="free" onValueChange={onValueChange} />);

    const free = screen.getByRole("radio", { name: "Free" });

    act(() => {
      free.focus();
    });
    // Both keys arrive before either move runs, as when the main thread is busy.
    fireEvent.keyDown(free, { key: "End" });
    fireEvent.keyDown(free, { key: "Home" });

    await waitFor(() => {
      expect(onValueChange.mock.calls).toEqual([["pro"], ["free"]]);
    });
    expect(free).toHaveFocus();
    expect(free).toBeChecked();
  });

  test("the onKeyDown and the onFocus of a consumer run too", async () => {
    const user = userEvent.setup();
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();

    render(<Plans defaultValue="team" onFocus={onFocus} onKeyDown={onKeyDown} />);
    await user.tab();
    await user.keyboard("{End}");

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onFocus).toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: "Pro" })).toBeChecked();
  });
});

test("End in a field of a card leaves the checked card alone", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();

  render(<PlanCards defaultValue="team" onValueChange={onValueChange} />);
  act(() => {
    screen.getByRole("textbox", { name: "Seats" }).focus();
  });
  await user.keyboard("{Home}{End}");

  expect(screen.getByRole("textbox", { name: "Seats" })).toHaveFocus();
  expect(onValueChange).not.toHaveBeenCalled();
});
