import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";

import { PACKAGE_MANAGER_STORAGE_KEY } from "#privacy/preferences";
import { InstallCommand } from "#tags/install-command";
import { stubContentWidth } from "#tests/unit/support/layout";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

/** The command each block on the page shows. */
function commands(): Array<string | null> {
  return screen.getAllByRole("group").map((command) => command.textContent);
}

describe("InstallCommand", () => {
  it("shows one package manager's command, and takes a pick over to every block and the next page", () => {
    stubContentWidth(900);
    render(
      <>
        <InstallCommand package="left-pad" />
        <InstallCommand dev package="left-pad" />
      </>,
    );

    expect(commands()).toEqual(["$ pnpm add left-pad", "$ pnpm add -D left-pad"]);
    expect(screen.getAllByRole("button", { name: "Copy install command" })).toHaveLength(2);

    const [first] = screen.getAllByRole("tablist", { name: "Package manager" });

    fireEvent.mouseDown(within(first!).getByRole("tab", { name: "npm" }));

    expect(commands()).toEqual(["$ npm install left-pad", "$ npm install -D left-pad"]);
    expect(localStorage.getItem(PACKAGE_MANAGER_STORAGE_KEY)).toBe("npm");
  });
});
