import { render, screen } from "@testing-library/react";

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
  ])("tells a screen reader that each thumb is out of use with %s", (_, disabled, isFieldsetDisabled) => {
    render(
      <fieldset disabled={isFieldsetDisabled}>
        <Slider aria-label="Volume" disabled={disabled} />
        <Slider aria-label="Price" defaultValue={[20, 80]} disabled={disabled} />
      </fieldset>,
    );

    expect(screen.getAllByRole("slider").map((thumb) => thumb.getAttribute("aria-disabled"))).toStrictEqual([
      "true",
      "true",
      "true",
    ]);
  });

  test("says nothing of the kind of a thumb in use", () => {
    render(<Slider aria-label="Volume" />);

    expect(screen.getByRole("slider", { name: "Volume" })).not.toHaveAttribute("aria-disabled");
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
