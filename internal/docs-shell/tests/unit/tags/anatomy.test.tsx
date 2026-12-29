import { cleanup, render, screen, within } from "@testing-library/react";

import { Anatomy } from "#tags/anatomy";
import { stubContentWidth } from "#tests/unit/support/layout";

afterEach(() => {
  cleanup();
});

function terms(container: HTMLElement): Array<string> {
  return [...container.querySelectorAll("dt, dd")].map((element) => element.textContent);
}

describe("Anatomy", () => {
  it("sets the list of parts beside what a reader writes and what the component renders", () => {
    stubContentWidth(900);
    const { container } = render(
      <Anatomy renders="The chevron." write="Every part.">
        <ul>
          <li>
            <code>Select</code>
          </li>
        </ul>
      </Anatomy>,
    );

    expect(
      within(screen.getByRole("region", { name: "Parts, scrolls sideways" })).getByRole("listitem").textContent,
    ).toBe("Select");
    expect(terms(container)).toEqual(["You write", "Every part.", "It renders for you", "The chevron."]);
  });

  it("leaves out the second note for a component that adds nothing of its own", () => {
    const { container } = render(<Anatomy write="Every part." />);

    expect(terms(container)).toEqual(["You write", "Every part."]);
  });
});
