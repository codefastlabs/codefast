import { cleanup, render, screen } from "@testing-library/react";

import { Feature } from "#tags/feature";
import { atPath } from "#tests/unit/support/router";

afterEach(() => {
  cleanup();
});

function renderFeature(href?: string): HTMLElement {
  render(
    atPath(
      "/",
      <ul>
        <Feature description="Resolve by token." href={href} title="Tokens" />
      </ul>,
    ),
  );

  return screen.getByRole("listitem");
}

describe("Feature", () => {
  it("links the whole card and names the target's kind above the title", () => {
    const item = renderFeature("/examples/basics/03-scopes");

    expect(screen.getByRole("link").getAttribute("href")).toBe("/examples/basics/03-scopes");
    expect(item.textContent).toBe("Example 03TokensResolve by token.");
  });

  it("shows no kind for a link the site cannot classify", () => {
    expect(renderFeature("/somewhere").textContent).toBe("TokensResolve by token.");
  });

  it("renders a plain card without href", () => {
    const item = renderFeature();

    expect(screen.queryByRole("link")).toBeNull();
    expect(item.textContent).toBe("TokensResolve by token.");
  });

  it("opens the card with the problem it removes, inline code set as code", () => {
    render(
      atPath(
        "/",
        <ul>
          <Feature description="Built for you." problem="A `bind()` per collaborator" title="Auto-mocking" />
        </ul>,
      ),
    );

    expect(screen.getByRole("listitem").textContent).toBe("A bind() per collaboratorAuto-mockingBuilt for you.");
    expect(screen.getByText("bind()").tagName).toBe("CODE");
  });

  it("names the eyebrow above the title, in place of the target's kind", () => {
    render(
      atPath(
        "/",
        <ul>
          <Feature
            description="Once."
            eyebrow="After hydration"
            href="/examples/basics/03-scopes"
            title="One request"
          />
        </ul>,
      ),
    );

    expect(screen.getByRole("listitem").textContent).toBe("After hydrationOne requestOnce.");
  });
});
