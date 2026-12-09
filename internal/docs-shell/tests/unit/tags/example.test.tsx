import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import { Example } from "#tags/example";
import { createMemoryConsentStorage, createTestRuntime, TestSite } from "#tests/unit/support/site";

afterEach(() => {
  cleanup();
});

const OUTPUT = ["════", "Example 01", "════", "▸ Section", "  ✓ kept", "  ✗ dropped", "plain"].join("\n");

function renderExample(props: { readonly readme?: string; readonly region?: string } = {}): void {
  render(
    <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
      <Example code="const a = 1;" name="01-basic" output={OUTPUT} path="packages/ui/examples/01-basic" {...props}>
        <pre>
          <code>const a = 1;</code>
        </pre>
      </Example>
    </TestSite>,
  );
}

describe("Example", () => {
  it("shows the run command from the package folder and opens on the captured output", () => {
    renderExample();

    expect(screen.getByText("npx tsx examples/01-basic/main.ts")).toBeDefined();
    expect(screen.getByRole("tab", { name: "Output" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText(/Captured from/).textContent).toBe(
      "Captured from examples/01-basic · @codefast/ui 1.2.3 · exit 0",
    );
  });

  it("bolds the banner title and sections, and keeps each marker's meaning for screen readers", () => {
    renderExample();

    expect(screen.getByText("Example 01").className).toContain("font-semibold");
    expect(screen.getByText("▸ Section").className).toContain("font-semibold");
    expect(screen.getByText("Passed:").className).toBe("sr-only");
    expect(screen.getByText("Failed:").className).toBe("sr-only");
    expect(screen.getByText("plain").className).not.toContain("font-semibold");
  });

  it("names the region under the code, and links the walkthrough on GitHub at the site's ref", () => {
    renderExample({ readme: "packages/ui/examples/01-basic/README.md", region: "setup" });

    fireEvent.mouseDown(screen.getByRole("tab", { name: "main.ts" }));

    expect(screen.getByText(/^From/).textContent).toBe("From examples/01-basic/main.ts · region setup");
    expect(screen.getByRole("link", { name: /Full walkthrough on GitHub/ }).getAttribute("href")).toContain(
      "/blob/main/packages/ui/examples/01-basic/README.md",
    );
  });
});
