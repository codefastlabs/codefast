import { cleanup, render, screen } from "@testing-library/react";

import { Chain, ChainLink } from "#tags/chain";

afterEach(() => {
  cleanup();
});

describe("Chain", () => {
  it("lists its links in order, names a fault to a screen reader, and captions the arrows", () => {
    render(
      <Chain caption="Each needs the next.">
        <ChainLink name="UserService" note="asked for" />
        <ChainLink name="app:Logger" note="not bound" tone="fault" />
      </Chain>,
    );

    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "UserServiceasked for",
      "app:LoggerAt fault: not bound",
    ]);
    expect(screen.getByRole("figure").querySelector("figcaption")?.textContent).toBe("Each needs the next.");
  });

  it("stands upright once it holds more links than fit beside each other", () => {
    const links = ["a", "b", "c", "d"].map((name) => <ChainLink key={name} name={name} note="layer" />);
    const { rerender } = render(<Chain caption="Layers.">{links.slice(0, 3)}</Chain>);

    expect(screen.getByRole("list").hasAttribute("data-upright")).toBe(false);
    rerender(<Chain caption="Layers.">{links}</Chain>);
    expect(screen.getByRole("list").hasAttribute("data-upright")).toBe(true);
  });
});
