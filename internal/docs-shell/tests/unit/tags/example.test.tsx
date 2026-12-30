import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import { Pre } from "#parts/code/code-block";
import { Example } from "#tags/example";
import { HeroContext } from "#tags/home-context";
import { stubContentWidth } from "#tests/unit/support/layout";
import { createMemoryConsentStorage, createTestRuntime, TestSite } from "#tests/unit/support/site";

afterEach(() => {
  cleanup();
});

const OUTPUT = ["════", "Example 01", "════", "▸ Section", "  ✓ kept", "  ✗ dropped", "plain"].join("\n");

function renderExample(
  props: { readonly quoted?: boolean; readonly readme?: string; readonly region?: string } = {},
): void {
  render(
    <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
      <Example
        files={[{ code: "const a = 1;", path: "main.ts" }]}
        name="01-basic"
        output={OUTPUT}
        path="packages/ui/examples/01-basic"
        run="npx tsx -C source examples/01-basic/main.ts"
        {...props}
      >
        <Pre>
          <code>const a = 1;</code>
        </Pre>
      </Example>
    </TestSite>,
  );
}

const LAYERED_FILES = [
  { code: 'import { bootstrap } from "./composition/bootstrap";', path: "main.ts" },
  { code: "export async function bootstrap() {}", path: "composition/bootstrap.ts" },
  { code: "export const appModule = {};", path: "composition/modules/app-module.ts" },
];

function renderLayeredExample({ inHero = false }: { readonly inHero?: boolean } = {}): void {
  render(
    <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
      <HeroContext value={inHero}>
        <Example
          files={LAYERED_FILES}
          name="21-shop"
          output="booted"
          path="packages/ui/examples/21-shop"
          region="boot"
          run="npx tsx -C source examples/21-shop/main.ts"
        >
          {LAYERED_FILES.map((file) => (
            <Pre key={file.path}>
              <code>{file.code}</code>
            </Pre>
          ))}
        </Example>
      </HeroContext>
    </TestSite>,
  );
}

describe("Example", () => {
  it("shows the run command from the package folder and opens on the captured output", () => {
    renderExample();

    expect(screen.getByText("npx tsx -C source examples/01-basic/main.ts")).toBeDefined();
    expect(screen.getByText(/^Run it in/).textContent).toMatch(/^Run it in packages\/ui of a clone of the repository/);
    expect(screen.getByRole("tab", { name: "Output" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText(/Captured from/).textContent).toBe("Captured from examples/01-basic · exit 0");
  });

  it("emphasises the banner title and sections, and reads each marker as words, not a glyph", () => {
    stubContentWidth(900);
    renderExample();

    const output = screen.getByLabelText("Captured output, scrollable");
    const lines = [...output.querySelectorAll("code > span")];

    expect(screen.getByText("Example 01").tagName).toBe("STRONG");
    expect(screen.getByText("▸ Section").tagName).toBe("STRONG");
    expect(screen.getByText("plain").tagName).not.toBe("STRONG");
    // The ✓ and ✗ become icons a screen reader names, before the line's text.
    expect(lines.map((line) => line.textContent?.trim())).toContain("check mark kept");
    expect(lines.map((line) => line.textContent?.trim())).toContain("cross mark dropped");
    expect(output.textContent).not.toMatch(/[✓✗]/);
    expect(output.querySelectorAll("svg[aria-hidden='true']")).toHaveLength(2);
  });

  it("says that a region is a part of its file, and links the walkthrough on GitHub at the site's ref", () => {
    stubContentWidth(900);
    renderExample({ readme: "packages/ui/examples/01-basic/README.md", region: "setup" });

    fireEvent.mouseDown(screen.getByRole("tab", { name: "main.ts" }));

    expect(screen.getByLabelText("main.ts, scrollable code")).toBeDefined();
    expect(screen.queryByText(/^Captured from/)).toBeNull();
    expect(screen.getByText(/^Part of/).textContent).toMatch(/^Part of main\.ts/);
    expect(screen.getByRole("link", { name: /^main\.ts/ }).getAttribute("href")).toContain(
      "/blob/main/packages/ui/examples/01-basic/main.ts",
    );
    expect(screen.getByRole("tablist", { name: "Example 01" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Copy command" })).toBeDefined();
    expect(screen.getByRole("link", { name: /Full walkthrough on GitHub/ }).getAttribute("href")).toContain(
      "/blob/main/packages/ui/examples/01-basic/README.md",
    );
  });

  it("quotes only the entry's code, headed by the file's name, on a page other than its own", () => {
    stubContentWidth(900);
    renderExample({ quoted: true, readme: "packages/ui/examples/01-basic/README.md", region: "setup" });

    expect(screen.getByText("const a = 1;")).toBeDefined();
    expect(screen.getByText("main.ts")).toBeDefined();
    expect(screen.getByRole("button", { name: "Copy code" })).toBeDefined();
    expect(screen.getByLabelText("main.ts, scrollable code")).toBeDefined();
    expect(screen.queryByText("npx tsx -C source examples/01-basic/main.ts")).toBeNull();
    expect(screen.queryByText(/^Run it in/)).toBeNull();
    expect(screen.queryByRole("tab", { name: "Output" })).toBeNull();
    expect(screen.queryByRole("link", { name: /Full walkthrough on GitHub/ })).toBeNull();
  });

  it("quotes an example of several files by its entry alone, which a home's hero names by its file", () => {
    stubContentWidth(900);
    renderLayeredExample({ inHero: true });

    expect(screen.getByRole("group", { name: "main.ts, scrollable code" }).textContent).toBe(LAYERED_FILES[0]?.code);
    expect(screen.getAllByRole("group")).toHaveLength(1);
    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("shows one file without a file tree", () => {
    renderExample();

    fireEvent.mouseDown(screen.getByRole("tab", { name: "main.ts" }));

    expect(screen.queryByRole("navigation", { name: /Files of example/ })).toBeNull();
    expect(screen.getByText("const a = 1;")).toBeDefined();
  });

  it("shows an example of several files as a tree beside the selected file, the entry first", () => {
    renderLayeredExample();

    fireEvent.mouseDown(screen.getByRole("tab", { name: "Code" }));

    const tree = screen.getByRole("navigation", { name: "Files of example 21-shop" });
    const entry = screen.getByRole("button", { name: "main.ts" });

    expect([...tree.querySelectorAll("li")].map((item) => item.firstElementChild?.textContent)).toEqual([
      "main.ts",
      "composition",
      "bootstrap.ts",
      "modules",
      "app-module.ts",
    ]);
    expect(entry.getAttribute("aria-current")).toBe("true");
    expect(screen.getByText(LAYERED_FILES[0]?.code ?? "")).toBeDefined();
    expect(screen.queryByText(LAYERED_FILES[1]?.code ?? "")).toBeNull();
  });

  it("switches the code to the file picked in the tree", () => {
    stubContentWidth(900);
    renderLayeredExample();

    fireEvent.mouseDown(screen.getByRole("tab", { name: "Code" }));
    fireEvent.click(screen.getByRole("button", { name: "bootstrap.ts" }));

    expect(screen.getByRole("button", { name: "bootstrap.ts" }).getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("button", { name: "main.ts" }).getAttribute("aria-current")).toBeNull();
    expect(screen.getByText(LAYERED_FILES[1]?.code ?? "")).toBeDefined();
    expect(screen.queryByText(LAYERED_FILES[0]?.code ?? "")).toBeNull();
    // The region belongs to the entry, so another file's code is named by its path alone.
    expect(screen.getByLabelText("composition/bootstrap.ts, scrollable code")).toBeDefined();
    expect(screen.queryByText(/^Part of/)).toBeNull();
  });
});
