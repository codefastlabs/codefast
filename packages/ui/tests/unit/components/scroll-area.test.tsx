import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";

import { ScrollArea } from "#components/scroll-area";
import { stubLayout } from "#tests/unit/support/layout";

function viewport(): HTMLElement {
  const element = document.querySelector<HTMLElement>("[data-slot=scroll-area-viewport]");

  if (element === null) {
    throw new Error("The area draws no part that scrolls.");
  }

  return element;
}

describe("scroll area", () => {
  test("is a Tab stop on the part that scrolls while its text overflows", () => {
    const layout = stubLayout({ scrollHeight: 900 });

    render(<ScrollArea>Releases</ScrollArea>);
    layout.report();

    expect(viewport()).toHaveAttribute("tabindex", "0");
    expect(viewport()).not.toHaveAttribute("role");
  });

  test("names the part that scrolls, as a region", async () => {
    const { container } = render(<ScrollArea aria-label="Releases">v1.4.0</ScrollArea>);

    expect(screen.getByRole("region", { name: "Releases" })).toBe(viewport());
    expect(container.querySelector("[data-slot=scroll-area]")).not.toHaveAttribute("aria-label");
    expect(await axe(container)).toHaveNoViolations();
  });

  test("takes its name from another element", () => {
    render(
      <>
        <h2 id="releases">Releases</h2>
        <ScrollArea aria-labelledby="releases">v1.4.0</ScrollArea>
      </>,
    );

    expect(screen.getByRole("region", { name: "Releases" })).toBe(viewport());
  });

  test("gives the part that scrolls the role and the tab index it is passed", () => {
    const layout = stubLayout({ scrollHeight: 900 });

    render(
      <ScrollArea aria-label="Build output" role="log" tabIndex={-1}>
        Done
      </ScrollArea>,
    );
    layout.report();

    expect(screen.getByRole("log", { name: "Build output" })).toBe(viewport());
    expect(viewport()).toHaveAttribute("tabindex", "-1");
  });
});
