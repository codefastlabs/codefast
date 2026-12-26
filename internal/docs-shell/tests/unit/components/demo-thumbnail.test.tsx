import { act, render } from "@testing-library/react";
import type { ReactNode } from "react";

import { DemoThumbnail, thumbnailScale } from "#components/demo-thumbnail";

vi.mock("virtual:docs-content/pages", () => ({ demos: {}, manifest: { pages: [], tree: [] }, pages: {} }));
vi.mock("#components/running-demo", () => ({
  HydrateOnView: ({ children }: { readonly children: ReactNode }) => children,
  RunningDemo: ({ name }: { readonly name: string }) => <p>{name}</p>,
}));

describe("thumbnailScale", () => {
  it("keeps a demo that fits a little under its size, and shrinks one that does not until all of it fits", () => {
    expect(thumbnailScale({ height: 100, width: 200 }, { height: 152, width: 300 })).toBe(0.9);
    expect(thumbnailScale({ height: 304, width: 200 }, { height: 152, width: 300 })).toBe(0.5);
    expect(thumbnailScale({ height: 100, width: 600 }, { height: 152, width: 300 })).toBe(0.5);
    expect(thumbnailScale({ height: 0, width: 0 }, { height: 152, width: 300 })).toBe(0.9);
  });
});

describe("DemoThumbnail", () => {
  const COLUMN = 352;
  const observers: Array<{ readonly elements: Array<Element>; readonly report: () => void }> = [];

  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        readonly elements: Array<Element> = [];

        constructor(report: () => void) {
          observers.push({ elements: this.elements, report });
        }

        disconnect(): void {}
        observe(element: Element): void {
          this.elements.push(element);
        }
        unobserve(): void {}
      },
    );
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(100);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(COLUMN);
  });

  afterEach(() => {
    observers.length = 0;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** Draws a demo that reaches past each side of its column, and gives the box of the card with the scale it chose. */
  function renderReaching(past: number): { readonly room: HTMLElement; readonly scale: () => number } {
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(COLUMN + past);

    const { container } = render(<DemoThumbnail className="h-40" demo="pagination-demo" />);
    const room = container.querySelector<HTMLElement>("[data-demo]")!;

    return {
      room,
      scale: () => Number(room.querySelector<HTMLElement>("[style]")!.style.getPropertyValue("--thumbnail-scale")),
    };
  }

  it("shows both ends of a demo that is wider than its column, and follows a card that changes its size", () => {
    const { room, scale } = renderReaching(44);

    vi.spyOn(room, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 330, 200));

    const [observer] = observers.filter(({ elements }) => elements.includes(room));

    act(() => observer!.report());
    expect(scale()).toBe(330 / (COLUMN + 2 * 44));

    vi.spyOn(room, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 220, 200));
    act(() => observer!.report());
    expect(scale()).toBe(220 / (COLUMN + 2 * 44));
  });
});
