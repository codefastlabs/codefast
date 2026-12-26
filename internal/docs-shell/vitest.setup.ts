// jsdom has no layout, so it has no ResizeObserver either. This one never reports, as if no box ever had a size; a test
// that needs a size stubs its own.
globalThis.ResizeObserver ??= class {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
};

// Radix gives the focus back in a timer, which needs the page that Vitest takes down after the last test.
afterAll(async () => {
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
});
