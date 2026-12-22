import { render, screen } from "@testing-library/react";

import { RadioCards, RadioCardsItem } from "#components/radio-cards";

describe("radio-cards", () => {
  test("className styles the card and radioClassName the radio", () => {
    render(
      <RadioCards aria-label="Plan">
        <RadioCardsItem className="card-class" radioClassName="radio-class" value="pro">
          Pro
        </RadioCardsItem>
      </RadioCards>,
    );

    const radio = screen.getByRole("radio", { name: "Pro" });

    expect(radio).toHaveClass("radio-class");
    expect(radio).not.toHaveClass("card-class");
    expect(radio.closest('[data-slot="radio-card"]')).toHaveClass("card-class");
  });
});
