import { cleanup, render, screen } from "@testing-library/react";

import { BareCodeContext, CodeBlockHeaderContext, Pre } from "#parts/code/code-block";
import { stubContentWidth } from "#tests/unit/support/layout";

afterEach(() => {
  cleanup();
});

describe("Pre", () => {
  it("draws a page's code in a block that names its language and copies its text", () => {
    stubContentWidth(900);
    render(
      <Pre {...{ "data-language": "ts" }}>
        <code>const a = 1;</code>
      </Pre>,
    );

    const code = screen.getByRole("group", { name: "Code, scrollable" });

    expect(code.tagName).toBe("PRE");
    expect(screen.getByText("ts")).toBeDefined();
    expect(screen.getByRole("button", { name: "Copy code" })).toBeDefined();
  });

  it("takes the label and the name a tag gives it, and draws the code alone inside a tag's own panel", () => {
    stubContentWidth(900);
    render(
      <CodeBlockHeaderContext value={{ label: "card.tsx", name: "demos/card.tsx, region usage" }}>
        <Pre>
          <code>one</code>
        </Pre>
        <BareCodeContext value>
          <Pre>
            <code>two</code>
          </Pre>
        </BareCodeContext>
      </CodeBlockHeaderContext>,
    );

    expect(screen.getAllByRole("group", { name: "demos/card.tsx, region usage, scrollable code" })).toHaveLength(2);
    expect(screen.getAllByText("card.tsx")).toHaveLength(1);
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });
});
