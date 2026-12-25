import { cleanup, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";

import { PageLink } from "#tags/page-link";
import { Related } from "#tags/related";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    ...props
  }: {
    readonly "aria-describedby"?: string;
    readonly children: ReactNode;
    readonly className: string;
    readonly to: string;
  }) => (
    <a {...props} href={to}>
      {children}
    </a>
  ),
}));

vi.mock("virtual:docs-content/pages", () => ({
  demos: { "input-demo": () => Promise.resolve({ default: () => <a href="/elsewhere">Input demo</a> }) },
  manifest: { pages: [], tree: [] },
  pages: {},
}));

// The card's demo hydrates on scroll; here it never comes into view.
class IdleIntersectionObserver {
  disconnect(): void {}
  observe(): void {}
  unobserve(): void {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", IdleIntersectionObserver);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Related", () => {
  it("links each component from a card whose thumbnail stays out of the way", () => {
    const { container } = render(
      <Related pages={[{ demo: "input-demo", href: "/components/form/input", reason: "For text.", title: "Input" }]} />,
    );
    const thumbnail = container.querySelector("[data-demo='input-demo']");

    expect(within(screen.getByRole("listitem")).getByRole("link", { name: "Input" }).getAttribute("href")).toBe(
      "/components/form/input",
    );
    expect(thumbnail?.hasAttribute("inert")).toBe(true);
    expect(thumbnail?.getAttribute("aria-hidden")).toBe("true");
    expect(thumbnail?.closest("a")).toBeNull();
  });

  it("describes each link with its own reason, and draws the code in it", () => {
    const page = { demo: "input-demo", href: "/components/form/input" };

    render(
      <Related
        pages={[
          { ...page, reason: "For one line of text.", title: "Input" },
          { ...page, href: "/components/form/textarea", reason: "When `rows` matter.", title: "Textarea" },
        ]}
      />,
    );

    expect(screen.getByRole("link", { description: "For one line of text.", name: "Input" })).toBeDefined();
    expect(screen.getByRole("link", { description: "When rows matter.", name: "Textarea" })).toBeDefined();
    expect(screen.getByText("rows").tagName).toBe("CODE");
  });
});

describe("PageLink", () => {
  it("links the page by its label alone, with the arrow hidden from assistive technology", () => {
    render(<PageLink href="/api/select" label="Select in the API tab" />);

    expect(screen.getByRole("link", { name: "Select in the API tab" }).getAttribute("href")).toBe("/api/select");
  });
});
