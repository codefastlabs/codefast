import { cleanup, render } from "@testing-library/react";

import { rich } from "#messages/rich";

afterEach(() => {
  cleanup();
});

describe("rich", () => {
  it("puts each element where the sentence places it", () => {
    const { container } = render(<p>{rich`From ${<code>main.ts</code>} · region ${<b>handle</b>}.`}</p>);

    expect(container.innerHTML).toBe("<p>From <code>main.ts</code> · region <b>handle</b>.</p>");
  });
});
