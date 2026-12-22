import type { DemoComponentProps } from "@internal/docs-content/manifest";
import { act, cleanup, render, screen } from "@testing-library/react";
import type { JSX } from "react";

import { demoModule } from "#page-loader";
import { Demo } from "#tags/demo";

function ConfigDemo({ CodeBlock }: DemoComponentProps): JSX.Element | null {
  return CodeBlock === undefined ? null : (
    <CodeBlock code="{}" label="tsconfig.json">
      {"{}"}
    </CodeBlock>
  );
}

vi.mock("virtual:docs-content/pages", () => ({
  demos: { "config-demo": () => Promise.resolve({ default: ConfigDemo }) },
  manifest: { pages: [], tree: [] },
  pages: {},
}));

/** Reports the demo in view as soon as it is observed, so it hydrates. */
class VisibleIntersectionObserver {
  readonly #callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback) {
    this.#callback = callback;
  }

  disconnect(): void {}
  observe(target: Element): void {
    queueMicrotask(() => {
      this.#callback([{ isIntersecting: true, target } as IntersectionObserverEntry], {} as IntersectionObserver);
    });
  }
  unobserve(): void {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", VisibleIntersectionObserver);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Demo", () => {
  it("hands its component the site's code block, with a copy button and the file's name on the region", async () => {
    await demoModule("config-demo");
    const { container } = await act(async () => render(<Demo name="config-demo" />));

    expect(screen.getByRole("button", { name: "Copy code" })).toBeTruthy();
    expect(container.querySelector("pre")?.getAttribute("aria-label")).toBe("tsconfig.json, scrollable code");
  });
});
