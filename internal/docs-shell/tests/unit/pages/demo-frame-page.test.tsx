import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { JSX } from "react";
import { useLayoutEffect, useRef } from "react";

import { demoModule } from "#data/page-loader";
import { DemoFramePage } from "#pages/demo-frame-page";

const scrollIntoView = vi.fn<() => void>();

function OpenDemo(): JSX.Element {
  const button = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    button.current?.scrollIntoView();
    button.current?.focus();
  }, []);

  return (
    <>
      <button type="button">Trigger</button>
      <div role="menu">
        <button ref={button} type="button">
          Open demo
        </button>
      </div>
    </>
  );
}

function QuietDemo(): JSX.Element {
  return (
    <>
      <button type="button">Trigger</button>
      <div role="alertdialog">
        <button type="button">Close</button>
      </div>
    </>
  );
}

vi.mock("virtual:docs-content/pages", () => ({
  demos: {
    "open-demo": () => Promise.resolve({ default: OpenDemo }),
    "quiet-demo": () => Promise.resolve({ default: QuietDemo }),
  },
  manifest: { pages: [], tree: [] },
  pages: {},
}));

async function renderFrame(search: string): Promise<void> {
  window.history.replaceState(null, "", `/demo-frame${search}`);
  await Promise.all([demoModule("open-demo").load(), demoModule("quiet-demo").load()]);
  await act(async () => {
    render(<DemoFramePage />);
  });
}

function settle(): void {
  act(() => {
    vi.runAllTimers();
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
  it("runs the demo its query names, and does not let it take the focus", async () => {
    await renderFrame("?name=open-demo");

    expect(screen.getByText("Open demo")).toBeTruthy();
    expect(document.activeElement).toBe(document.body);
  });

  it("is inert until the demo settles, since `select` on an input focuses it as `focus` does", async () => {
    await renderFrame("?name=open-demo");

    expect(document.body.inert).toBe(true);

    settle();

    expect(document.body.inert).toBe(false);
  });

  it("sends a visitor who tabs in to the element the overlay asked for, and does not tell the overlays", async () => {
    const focusOutside = vi.fn<() => void>();

    await renderFrame("?name=open-demo");
    settle();
    document.addEventListener("focusin", focusOutside);
    screen.getByText("Trigger").focus();

    expect(document.activeElement).toBe(screen.getByText("Open demo"));
    expect(focusOutside).not.toHaveBeenCalled();

    screen.getByText("Trigger").focus();
    document.removeEventListener("focusin", focusOutside);

    expect(focusOutside).toHaveBeenCalledOnce();
  });

  it("sends a visitor who tabs in to the first control of an overlay that asked for no focus", async () => {
    await renderFrame("?name=quiet-demo");
    settle();
    screen.getByText("Trigger").focus();

    expect(document.activeElement).toBe(screen.getByText("Close"));
  });

  it("lets Tab leave an open menu, which would cancel it", async () => {
    const cancel = vi.fn<() => void>();

    await renderFrame("?name=open-demo");
    settle();
    document.addEventListener("keydown", cancel);
    fireEvent.keyDown(screen.getByText("Open demo"), { key: "Tab" });

    expect(cancel).not.toHaveBeenCalled();
    expect(document.body.inert).toBe(true);

    settle();
    fireEvent.keyDown(screen.getByText("Open demo"), { key: "ArrowDown" });
    document.removeEventListener("keydown", cancel);

    expect(document.body.inert).toBe(false);
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("does not tell the demo that the frame lost the focus or changed size", async () => {
    const close = vi.fn<() => void>();

    await renderFrame("?name=open-demo");
    window.addEventListener("blur", close);
    window.addEventListener("resize", close);
    window.dispatchEvent(new Event("blur"));
    window.dispatchEvent(new Event("resize"));
    window.removeEventListener("blur", close);
    window.removeEventListener("resize", close);

    expect(close).not.toHaveBeenCalled();
  });

  it("does not let a demo scroll the page around the frame as it opens, and lets it scroll afterwards", async () => {
    await renderFrame("?name=open-demo");

    expect(scrollIntoView).not.toHaveBeenCalled();

    settle();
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
