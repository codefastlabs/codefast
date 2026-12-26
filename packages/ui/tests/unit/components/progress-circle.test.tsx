import { render, screen } from "@testing-library/react";

import { ProgressCircle } from "#components/progress-circle";

describe("progress-circle", () => {
  test("prints the share of the range, not the raw value", () => {
    render(<ProgressCircle showValue animated={false} max={50} value={20} />);

    expect(screen.getByText("40%")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "40%");
  });

  test("is a meter when it shows a level", () => {
    render(<ProgressCircle animated={false} aria-label="Storage" max={50} role="meter" value={20} />);

    expect(screen.getByRole("meter", { name: "Storage" })).toHaveAttribute("aria-valuenow", "20");
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  test("is no meter while the level is unknown, since a meter always has a value", () => {
    render(<ProgressCircle animated={false} aria-label="Storage" role="meter" value={null} />);

    expect(screen.getByRole("progressbar", { name: "Storage" })).not.toHaveAttribute("aria-valuenow");
  });

  test("counts the range from min", () => {
    render(<ProgressCircle showValue animated={false} max={30} min={10} value={15} />);

    expect(screen.getByText("25%")).toBeInTheDocument();
  });

  test("prints the text formatValue returns", () => {
    render(
      <ProgressCircle
        showValue
        animated={false}
        formatValue={(value) => `${value.toString()} GB`}
        max={5}
        value={2.5}
      />,
    );

    expect(screen.getByText("2.5 GB")).toBeInTheDocument();
  });

  test("still hands renderLabel the raw value", () => {
    render(<ProgressCircle animated={false} max={50} renderLabel={({ value }) => <b>{value} of 50</b>} value={20} />);

    expect(screen.getByText("20 of 50")).toBeInTheDocument();
  });

  test.each([
    ["the percentage", {}],
    ["the text formatValue returns", { formatValue: (value: number): string => `${value.toString()} GB` }],
  ])("prints nothing instead of %s while the progress is unknown", (_, props) => {
    const { container, rerender } = render(<ProgressCircle showValue animated={false} value={null} {...props} />);

    expect(container.textContent).toBe("");
    expect(screen.getByRole("progressbar")).not.toHaveAttribute("aria-valuenow");
    expect(screen.getByRole("progressbar")).not.toHaveAttribute("aria-valuetext");

    rerender(<ProgressCircle showValue animated={false} value={0} {...props} />);

    expect(container.textContent).toMatch(/^0/);
  });

  test("prints 0% without a value", () => {
    render(<ProgressCircle showValue animated={false} />);

    expect(screen.getByText("0%")).toBeInTheDocument();
  });

  test("still draws renderLabel while the progress is unknown", () => {
    render(<ProgressCircle animated={false} renderLabel={() => <button type="button">Stop</button>} value={null} />);

    expect(screen.getByRole("button", { name: "Stop" })).toBeInTheDocument();
  });

  test("takes the progressbar's name from aria-label or aria-labelledby, and is named Progress otherwise", () => {
    render(
      <>
        <span id="disk">Disk used</span>
        <ProgressCircle value={1} />
        <ProgressCircle aria-label="Upload" value={1} />
        <ProgressCircle aria-labelledby="disk" value={1} />
      </>,
    );

    expect(screen.getByRole("progressbar", { name: "Progress" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Upload" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Disk used" })).toBeInTheDocument();
  });

  test("the ring eases only while animated", () => {
    const { container, rerender } = render(<ProgressCircle animated={false} value={20} />);
    const [, indicator] = container.querySelectorAll("circle");

    expect(indicator?.style.transitionDuration).toBe("0ms");

    rerender(<ProgressCircle animationDuration={300} value={20} />);

    expect(indicator?.style.transitionDuration).toBe("300ms");
  });
});
