/**
 * Stands in for the layout jsdom does not do, until the test ends: every element is visible and 100px wide, its content
 * is `contentWidth` wide, and a `ResizeObserver` reports as soon as it observes, once, since no size changes.
 */
export function stubContentWidth(contentWidth: number): void {
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(100);
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(contentWidth);
  Element.prototype.checkVisibility = () => true;

  vi.stubGlobal(
    "ResizeObserver",
    class {
      private report: (() => void) | undefined;

      constructor(report: () => void) {
        this.report = report;
      }

      disconnect(): void {}

      observe(): void {
        this.report?.();
        this.report = undefined;
      }
    },
  );

  onTestFinished(() => {
    Reflect.deleteProperty(Element.prototype, "checkVisibility");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
}
