import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Label } from "#components/label";
import { Slider } from "#components/slider";

describe("slider", () => {
  // Radix measures each thumb with it, and jsdom has none.
  beforeEach(() => {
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

  test("gives a single thumb the name and description passed to it", () => {
    render(
      <>
        <p id="volume-hint">In percent</p>
        <Slider aria-describedby="volume-hint" aria-label="Volume" defaultValue={[50]} />
      </>,
    );

    const thumb = screen.getByRole("slider", { name: "Volume" });

    expect(thumb).toHaveAccessibleDescription("In percent");
    expect(document.querySelector('[data-slot="slider"]')).not.toHaveAttribute("aria-label");
  });

  test("names a single thumb from an element", () => {
    render(
      <>
        <span id="volume">Volume</span>
        <Slider aria-labelledby="volume" value={[50]} />
      </>,
    );

    expect(screen.getByRole("slider", { name: "Volume" })).toBeInTheDocument();
  });

  test("groups several thumbs under the name and leaves each its own", () => {
    render(<Slider aria-label="Price" defaultValue={[20, 80]} />);

    expect(screen.getByRole("group", { name: "Price" })).toBeInTheDocument();
    expect(screen.getAllByRole("slider").map((thumb) => thumb.getAttribute("aria-label"))).toStrictEqual([
      "Minimum",
      "Maximum",
    ]);
  });

  test.each<[string, boolean, boolean]>([
    ["its own `disabled`", true, false],
    ["a disabled fieldset", false, true],
  ])("takes each thumb out of use with %s", (_, disabled, isFieldsetDisabled) => {
    render(
      <fieldset disabled={isFieldsetDisabled}>
        <Slider aria-label="Volume" disabled={disabled} />
        <Slider aria-label="Price" defaultValue={[20, 80]} disabled={disabled} />
      </fieldset>,
    );

    const thumbs = screen.getAllByRole("slider");

    expect(thumbs).toHaveLength(3);
    expect(thumbs.filter((thumb) => thumb.matches(":enabled"))).toStrictEqual([]);
  });

  test("takes its name from a label with `htmlFor`, which leads to the thumb", async () => {
    const user = userEvent.setup();

    render(
      <>
        <Label htmlFor="volume">Volume</Label>
        <Slider defaultValue={[50]} id="volume" />
      </>,
    );
    await user.click(screen.getByText("Volume"));

    expect(screen.getByRole("slider", { name: "Volume" })).toHaveFocus();
  });

  test.each<[string, Array<number>]>([
    ["several thumbs", [20, 80]],
    ["none", []],
  ])("gives its `id` to the group with %s", (_, value) => {
    render(<Slider aria-label="Price" id="price" value={value} />);

    expect(screen.getByRole("group", { name: "Price" })).toHaveAttribute("id", "price");
  });

  test("is one field in its form, by a name that is the `id` too", () => {
    render(
      <form aria-label="Sound">
        <Slider aria-label="Volume" defaultValue={[50]} id="volume" name="volume" />
      </form>,
    );

    expect(screen.getByRole<HTMLFormElement>("form").elements.namedItem("volume")).toHaveValue("50");
  });

  test("keeps a press from a label around it, which would move the focus to the first thumb", () => {
    render(
      // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- its controls are the thumbs
      <label>
        Price
        <Slider defaultValue={[20, 80]} />
      </label>,
    );

    const [first, second] = screen.getAllByRole("slider");
    const handlePress = vi.fn();

    first?.addEventListener("click", handlePress);
    fireEvent.click(second?.parentElement ?? document.body);

    expect(handlePress).not.toHaveBeenCalled();
  });

  test("does not tell those around it of a press by the space bar", async () => {
    const user = userEvent.setup();
    const handlePress = vi.fn();

    render(
      // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- a row
      <div onClick={handlePress}>
        <Slider aria-label="Volume" />
      </div>,
    );
    await user.tab();
    await user.keyboard(" ");

    expect(screen.getByRole("slider", { name: "Volume" })).toHaveFocus();
    expect(handlePress).not.toHaveBeenCalled();
  });

  test("tells a screen reader of an error on the element that has a role: a lone thumb, or the group", () => {
    render(
      <>
        <Slider aria-invalid aria-label="Volume" />
        <Slider aria-invalid aria-label="Price" defaultValue={[20, 80]} />
      </>,
    );

    expect(screen.getByRole("slider", { name: "Volume" })).toBeInvalid();
    expect(screen.getByRole("group", { name: "Price" })).toBeInvalid();
  });

  test("draws one thumb, at the minimum, when given no value", () => {
    render(<Slider aria-label="Volume" min={10} />);

    expect(screen.getByRole("slider", { name: "Volume" })).toHaveAttribute("aria-valuenow", "10");
  });
});
