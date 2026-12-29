import type { DemoComponentProps } from "@internal/docs-content/manifest";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import type { JSX } from "react";

import { demoModule } from "#data/page-loader";
import { Demo } from "#tags/demo";
import { stubContentWidth } from "#tests/unit/support/layout";
import { renderInSite } from "#tests/unit/support/site";

function ConfigDemo({ CodeBlock }: DemoComponentProps): JSX.Element | null {
  return CodeBlock === undefined ? null : (
    <CodeBlock code="{}" label="tsconfig.json">
      {"{}"}
    </CodeBlock>
  );
}

function VersionDemo({ version }: DemoComponentProps): JSX.Element {
  return <p>Runs {version}</p>;
}

function ChoiceDemo(): JSX.Element {
  return (
    <>
      <label>
        <input type="radio" />
        scoped
      </label>
      <label>
        <input type="checkbox" />
        signal
      </label>
    </>
  );
}

vi.mock("virtual:docs-content/pages", () => ({
  demos: {
    "choice-demo": () => Promise.resolve({ default: ChoiceDemo }),
    "config-demo": () => Promise.resolve({ default: ConfigDemo }),
    "version-demo": () => Promise.resolve({ default: VersionDemo }),
  },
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
    stubContentWidth(900);
    await demoModule("config-demo").load();
    const { container } = await act(async () => renderInSite(<Demo name="config-demo" />));

    expect(screen.getByRole("button", { name: "Copy code" })).toBeTruthy();
    expect(container.querySelector("pre")?.getAttribute("aria-label")).toBe("tsconfig.json, scrollable code");
  });

  it("hands its component the version of the site's package", async () => {
    await demoModule("version-demo").load();
    await act(async () => renderInSite(<Demo name="version-demo" />));

    expect(screen.getByText("Runs 1.2.3")).toBeTruthy();
  });

  it("scrolls the label of a radio just checked into view, and leaves a checkbox where it is", async () => {
    const revealed: Array<string | null> = [];

    Element.prototype.scrollIntoView = function scrollIntoView(this: Element): void {
      revealed.push(this.textContent);
    };

    await demoModule("choice-demo").load();
    await act(async () => renderInSite(<Demo name="choice-demo" />));
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("radio"));

    expect(revealed).toEqual(["scoped"]);
  });
});
