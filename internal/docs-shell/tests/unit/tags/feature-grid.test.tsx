import { cleanup, render, screen } from "@testing-library/react";

import { Feature } from "#tags/feature";
import { FeatureGrid } from "#tags/feature-grid";
import type { FeatureGridVariant } from "#tags/feature-grid";

afterEach(() => {
  cleanup();
});

/** How many boxes the grid outlines as cards, for two features. */
function cardsIn(variant: FeatureGridVariant): number {
  const { container } = render(
    <FeatureGrid variant={variant}>
      <Feature description="Nothing is measured until you allow it." eyebrow="Opt-in" title="The EU" />
      <Feature description="Measured until you decline." eyebrow="Opt-out" title="Elsewhere" />
    </FeatureGrid>,
  );

  return container.querySelectorAll(".bg-card").length;
}

describe("FeatureGrid", () => {
  it.each([
    ["cards", 2],
    ["pairs", 2],
    ["panels", 0],
    ["rows", 1],
  ] as const)("lists its features as %s", (variant, cards) => {
    expect(cardsIn(variant)).toBe(cards);
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Opt-inThe EUNothing is measured until you allow it.",
      "Opt-outElsewhereMeasured until you decline.",
    ]);
  });

  it("describes its features as terms in a list", () => {
    expect(cardsIn("list")).toBe(0);
    expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual(["The EU", "Elsewhere"]);
  });
});
