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

  it("emphasises the banner title and sections, and reads each marker as words, not a glyph", () => {
    renderExample();

    const output = screen.getByLabelText("Captured output, scrollable");
    const lines = [...output.querySelectorAll("code > span")];

    expect(screen.getByText("Example 01").tagName).toBe("STRONG");
    expect(screen.getByText("▸ Section").tagName).toBe("STRONG");
    expect(screen.getByText("plain").tagName).not.toBe("STRONG");
    // The ✓ and ✗ become hidden icons, so what a screen reader hears is the word before the text.
    expect(lines.map((line) => line.textContent?.trim())).toContain("Passed: kept");
    expect(lines.map((line) => line.textContent?.trim())).toContain("Failed: dropped");
    expect(output.textContent).not.toMatch(/[✓✗]/);
    expect(output.querySelectorAll("svg[aria-hidden='true']")).toHaveLength(2);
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
