import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

import { CopyButton } from "#components/code/copy-button";

const originalClipboard = navigator.clipboard;
const writeText = vi.fn<(text: string) => Promise<void>>();

function setClipboard(value: unknown): void {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value });
}

/** The button's name and what its live region says. */
function outcome(): readonly [name: string | null, said: string | null] {
  return [screen.getByRole("button").getAttribute("aria-label"), screen.getByRole("status").textContent];
}

/** Presses the button and lets a copy that is already decided come through. */
async function press(): Promise<void> {
  await act(async () => {
    fireEvent.click(screen.getByRole("button"));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  writeText.mockReset();
  writeText.mockResolvedValue(undefined);
  setClipboard({ writeText });
  render(<CopyButton label="Copy output" text="the output" />);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  setClipboard(originalClipboard);
});

describe("CopyButton", () => {
  it("copies its text, and shows and says so for two seconds", async () => {
    expect(outcome()).toEqual(["Copy output", ""]);

    await press();

    expect(writeText).toHaveBeenCalledExactlyOnceWith("the output");
    expect(outcome()).toEqual(["Copied", "Copied to clipboard"]);

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(outcome()).toEqual(["Copy output", ""]);
  });

  it("says a second copy like the first, since a live region says only what changes", async () => {
    await press();

    const second = Promise.withResolvers<void>();

    writeText.mockReturnValue(second.promise);
    await press();

    expect(outcome()).toEqual(["Copy output", ""]);

    await act(async () => {
      second.resolve();
    });

    expect(outcome()).toEqual(["Copied", "Copied to clipboard"]);

    // The second outcome shows for its own two seconds, not for what was left of the first one's.
    act(() => {
      vi.advanceTimersByTime(1999);
    });

    expect(outcome()).toEqual(["Copied", "Copied to clipboard"]);
  });

  it.each([
    ["the browser refuses the copy", { writeText: () => Promise.reject(new Error("refused")) }],
    ["the page has no clipboard, as over plain HTTP", undefined],
  ])("tells the reader to copy by hand when %s", async (_when, clipboard) => {
    setClipboard(clipboard);
    await press();

    expect(outcome()).toEqual(["Copy failed", "Copy failed. Select the code and copy it."]);
  });
});
