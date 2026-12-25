import { act } from "@testing-library/react";

export interface StubbedLayout {
  clientHeight: number;
  clientWidth: number;
  scrollHeight: number;
  scrollWidth: number;
  /** Calls each observer that has elements it has not reported yet, as a browser does after it lays the page out. */
  readonly report: () => void;
}

/**
 * Stands in for the layout jsdom does not do, until the test ends: every element has the sizes of the returned object, a
 * `ResizeObserver` reports when told to, and an element is visible unless it is in a `hidden` one.
 */
export function stubLayout(sizes: Partial<Omit<StubbedLayout, "report">> = {}): StubbedLayout {
  const waiting = new Set<() => void>();
  const layout: StubbedLayout = {
    clientHeight: 100,
    clientWidth: 100,
    scrollHeight: 100,
    scrollWidth: 100,
    ...sizes,
    report: () => {
      act(() => {
        const callbacks = [...waiting];

        waiting.clear();

        for (const callback of callbacks) {
          callback();
        }
      });
    },
  };

  for (const size of ["clientHeight", "clientWidth", "scrollHeight", "scrollWidth"] as const) {
    vi.spyOn(Element.prototype, size, "get").mockImplementation(() => layout[size]);
  }

  vi.stubGlobal(
    "ResizeObserver",
    class {
      private readonly callback: () => void;

      constructor(callback: () => void) {
        this.callback = callback;
      }

      disconnect(): void {
        waiting.delete(this.callback);
      }

      observe(): void {
        waiting.add(this.callback);
      }

      unobserve(): void {}
    },
  );

  Element.prototype.checkVisibility = function checkVisibility() {
    return this.closest("[hidden]") === null;
  };

  onTestFinished(() => {
    Reflect.deleteProperty(Element.prototype, "checkVisibility");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  return layout;
}
