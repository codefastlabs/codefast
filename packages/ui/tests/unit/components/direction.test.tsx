import { render, screen } from "@testing-library/react";
import type { JSX } from "react";

import { DirectionProvider, useDirection } from "#components/direction";

function Reading(): JSX.Element {
  return <output>{useDirection()}</output>;
}

describe("direction", () => {
  test("takes the direction alias on its own", () => {
    render(
      <DirectionProvider direction="rtl">
        <Reading />
      </DirectionProvider>,
    );

    expect(screen.getByRole("status")).toHaveTextContent("rtl");
  });

  test("keeps the direction above it when given none", () => {
    render(
      <DirectionProvider dir="rtl">
        <DirectionProvider>
          <Reading />
        </DirectionProvider>
      </DirectionProvider>,
    );

    expect(screen.getByRole("status")).toHaveTextContent("rtl");
  });
});
