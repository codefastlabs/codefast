import { render, screen } from "@testing-library/react";

import { CheckboxCards, CheckboxCardsItem } from "#components/checkbox-cards";

describe("checkbox-cards", () => {
  test("names each box from its card's text", () => {
    render(
      <CheckboxCards aria-label="Add-ons">
        <CheckboxCardsItem value="backups">Daily backups</CheckboxCardsItem>
      </CheckboxCards>,
    );

    expect(screen.getByRole("checkbox", { name: "Daily backups" })).toBeInTheDocument();
  });
});
