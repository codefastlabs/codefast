// jsdom has no layout, so it has no ResizeObserver either. This one never reports, as if no box ever had a size; a test
// that needs a size stubs its own.
globalThis.ResizeObserver ??= class {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
};
