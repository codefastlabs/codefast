import { render, screen } from "@testing-library/react";

import { ProgressCircle } from "#components/progress-circle";

describe("progress-circle", () => {
  test("prints the share of the range, not the raw value", () => {
    render(<ProgressCircle showValue animated={false} max={50} value={20} />);

    expect(screen.getByText("40%")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "40%");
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
