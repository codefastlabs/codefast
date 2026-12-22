import { cleanup, render, screen, within } from "@testing-library/react";

import { Fit } from "#tags/fit";

afterEach(() => {
  cleanup();
});

describe("Fit", () => {
  it("draws a card per heading, holding what follows it", () => {
    const { container } = render(
      <Fit>
        <h3>Reach for it when</h3>
        <ul>
          <li>You ship ES modules.</li>
        </ul>
        <h3>Look elsewhere when</h3>
        <ul>
          <li>You emit CommonJS.</li>
        </ul>
      </Fit>,
    );
    const cards = container.querySelectorAll<HTMLElement>(":scope > div > div");

    expect(cards).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "Reach for it when" }).parentElement).toBe(cards[0]);
    expect(within(cards[1] ?? container).getByRole("listitem").textContent).toBe("You emit CommonJS.");
  });
});
