import type { EventEmitter } from "node:events";
import { format } from "node:util";
import { threadId } from "node:worker_threads";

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

// The channel of Node reaches every thread, and each test file runs in one: what a visitor chooses in one file would
// come to the pages of another, as from a second tab.
globalThis.BroadcastChannel = class extends BroadcastChannel {
  constructor(name: string) {
    super(`${name} in thread ${String(threadId)}`);
  }
};

// jsdom has no layout, so it has no ResizeObserver either. This one never reports, as if no box ever had a size; a test
// that needs a size stubs its own.
globalThis.ResizeObserver ??= class {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
};

// Nor does anything scroll there. A test of the site build runs in Node, which has no elements.
globalThis.scrollTo = () => undefined;

if (typeof Element !== "undefined") {
  Element.prototype.scrollIntoView = () => undefined;
}

// Radix gives the focus back in a timer, which needs the page that Vitest takes down after the last test.
afterAll(async () => {
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
  failOnReports();
});
