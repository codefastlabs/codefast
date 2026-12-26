import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { JSX } from "react";
import { useState } from "react";

import { CodePre } from "#components/code/code-pre";
import { CodeTabs } from "#components/code/code-tabs";

const originalClipboard = navigator.clipboard;
const writeText = vi.fn<(text: string) => Promise<void>>();

function Panel(): JSX.Element {
  const [view, setView] = useState<"code" | "output">("output");

  return (
    <CodeTabs
      aria-label="Example 01"
      data-slot="example"
      tabs={[
        {
          content: <CodePre aria-label="main.ts, scrollable code">const a = 1;</CodePre>,
          copyLabel: "Copy code",
          label: "main.ts",
          text: "the whole file",
          value: "code",
        },
        {
          content: <CodePre aria-label="Captured output, scrollable">1</CodePre>,
          copyLabel: "Copy output",
          label: "Output",
          text: "the output",
          value: "output",
        },
      ]}
      value={view}
      onValueChange={setView}
    />
  );
}

beforeEach(() => {
  writeText.mockReset();
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  render(<Panel />);
});

afterEach(() => {
  cleanup();
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard });
});

describe("CodeTabs", () => {
  it("shows one view at a time, and copies the one that shows", async () => {
    expect(screen.getByRole("group", { name: "Captured output, scrollable" })).toBeDefined();
    expect(screen.queryByRole("group", { name: "main.ts, scrollable code" })).toBeNull();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy output" }));
    });

    expect(screen.getByRole("button", { name: "Copied" })).toBeDefined();

    fireEvent.mouseDown(screen.getByRole("tab", { name: "main.ts" }));

    expect(screen.getByRole("group", { name: "main.ts, scrollable code" })).toBeDefined();

    // The view just opened was not copied, so its button does not say that it was.
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
    });

    expect(writeText.mock.calls).toEqual([["the output"], ["the whole file"]]);
  });

  it("leaves the code box as the one place in a panel that stops Tab for scrolling", () => {
    const panel = screen.getByRole("tabpanel");

    expect(panel.hasAttribute("tabindex")).toBe(false);
    expect(panel.querySelectorAll("[tabindex='0']")).toHaveLength(1);
  });

  it("gives every tab the tap area of a phone control", () => {
    expect(screen.getAllByRole("tab").map((tab) => tab.classList.contains("hit-area"))).toEqual([true, true]);
  });
});
