import "@testing-library/jest-dom/vitest";
import "jest-axe/extend-expect";

// Radix gives the focus back in a timer, which needs the page that Vitest takes down after the last test.
afterAll(async () => {
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
});
