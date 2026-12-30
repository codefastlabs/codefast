import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

import { CommandLine, CommandRow } from "#parts/code/command-line";
import { stubContentWidth } from "#tests/unit/support/layout";

afterEach(() => {
  cleanup();
});

describe("CommandLine", () => {
  it("is a Tab stop with a name while the command does not fit, and leaves the prompt out of it", () => {
    stubContentWidth(900);
    render(<CommandLine aria-label="Install command">pnpm add left-pad</CommandLine>);

    const command = screen.getByRole("group", { name: "Install command" });

    expect(command.tabIndex).toBe(0);
    expect(command.textContent).toBe("pnpm add left-pad");
  });

  it("is no Tab stop while the command fits", () => {
    stubContentWidth(100);
    render(<CommandLine aria-label="Install command">pnpm add left-pad</CommandLine>);

    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.getByText("pnpm add left-pad").closest("[tabindex]")).toBeNull();
  });
});

describe("CommandRow", () => {
  it("copies the command without its prompt", async () => {
    const originalClipboard = navigator.clipboard;
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);

    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    onTestFinished(() => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard });
    });
    render(
      <CommandRow aria-label="Install command for ui" copyLabel="Copy install command for ui">
        pnpm add @codefast/ui
      </CommandRow>,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy install command for ui" }));
    });

    expect(writeText).toHaveBeenCalledExactlyOnceWith("pnpm add @codefast/ui");
  });
});
