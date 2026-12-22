import { render, screen } from "@testing-library/react";

import { EmptyMedia } from "#components/empty";

describe("empty", () => {
  test("EmptyMedia carries its own name as its slot", () => {
    render(<EmptyMedia>icon</EmptyMedia>);

    expect(screen.getByText("icon")).toHaveAttribute("data-slot", "empty-media");
  });
});
