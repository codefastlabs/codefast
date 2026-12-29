import type { EventEmitter } from "node:events";
import { format } from "node:util";

import "@testing-library/jest-dom/vitest";
import "jest-axe/extend-expect";

// Vitest hides what a passing test prints, and React, the libraries and jsdom report a fault in no other way. A test
// that expects a report puts a mock in the place of the method.
const reports: Array<string> = [];
const { jsdom } = globalThis as { readonly jsdom?: { readonly virtualConsole: EventEmitter } };

for (const method of ["error", "warn"] as const) {
  const print = console[method];

  console[method] = (...parts: ReadonlyArray<unknown>): void => {
    reports.push(format(...parts));
    print(...parts);
  };
}

// jsdom has a console of its own, which also hears of what a listener in a frame throws.
jsdom?.virtualConsole.on("jsdomError", (error: unknown) => {
  reports.push(format(error));
});

function failOnReports(): void {
  const heard = reports.splice(0);

  if (heard.length > 0) {
    throw new Error(`The test printed:\n\n${heard.join("\n\n")}`);
  }
}

// Registered before the test registers its own, so it comes last and hears of those too.
beforeEach(() => {
  onTestFinished(failOnReports);
});

// Radix gives the focus back in a timer, which needs the page that Vitest takes down after the last test.
afterAll(async () => {
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
  failOnReports();
});
