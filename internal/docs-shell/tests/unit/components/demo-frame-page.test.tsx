import { act, cleanup, render, screen } from "@testing-library/react";
import type { JSX } from "react";
import { useLayoutEffect, useRef } from "react";

import { DemoFramePage } from "#components/demo-frame-page";
import { demoModule } from "#page-loader";

const scrollIntoView = vi.fn<() => void>();

function OpenDemo(): JSX.Element {
  const button = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    button.current?.scrollIntoView();
  }, []);

  return (
    <button ref={button} type="button">
      Open demo
    </button>
  );
}

vi.mock("virtual:docs-content/pages", () => ({
  demos: { "open-demo": () => Promise.resolve({ default: OpenDemo }) },
  manifest: { pages: [], tree: [] },
  pages: {},
}));

async function renderFrame(search: string): Promise<void> {
  window.history.replaceState(null, "", `/demo-frame${search}`);
  await demoModule("open-demo");
  await act(async () => {
    render(<DemoFramePage />);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  Element.prototype.scrollIntoView = scrollIntoView;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  scrollIntoView.mockClear();
  window.history.replaceState(null, "", "/");
});

describe("DemoFramePage", () => {
  it("runs the demo its query names, inert until its overlays have settled", async () => {
    await renderFrame("?name=open-demo");

    expect(screen.getByText("Open demo")).toBeTruthy();
    expect(document.body.inert).toBe(true);

    act(() => {
      vi.runAllTimers();
    });

    expect(document.body.inert).toBe(false);
  });

  it("does not let a demo scroll the page around the frame as it opens, and lets it scroll afterwards", async () => {
    await renderFrame("?name=open-demo");

    expect(scrollIntoView).not.toHaveBeenCalled();

    act(() => {
      vi.runAllTimers();
    });
    screen.getByText("Open demo").scrollIntoView();

    expect(scrollIntoView).toHaveBeenCalledOnce();
  });

  it("keeps the wheel from a modal overlay's scroll lock, so the page still scrolls under the pointer", async () => {
    const lock = vi.fn<() => void>();

    await renderFrame("?name=open-demo");
    document.addEventListener("wheel", lock);
    screen.getByText("Open demo").dispatchEvent(new WheelEvent("wheel", { bubbles: true }));
    document.removeEventListener("wheel", lock);

    expect(lock).not.toHaveBeenCalled();
  });

  it("renders no demo when the query names none", async () => {
    await renderFrame("");

    expect(screen.getByRole("main").childElementCount).toBe(0);
  });
});
