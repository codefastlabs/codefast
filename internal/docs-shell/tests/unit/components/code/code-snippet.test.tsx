import { cleanup, render, screen } from "@testing-library/react";

import { CodeSnippet } from "#components/code/code-snippet";

afterEach(() => {
  cleanup();
});

describe("CodeSnippet", () => {
  it("draws named code alone, with no header and nothing to press", () => {
    render(<CodeSnippet aria-label="Example code, scrollable">const a = 1;</CodeSnippet>);

    const code = screen.getByRole("group", { name: "Example code, scrollable" });

    expect(code.textContent).toBe("const a = 1;");
    expect(code.parentElement?.childElementCount).toBe(1);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
