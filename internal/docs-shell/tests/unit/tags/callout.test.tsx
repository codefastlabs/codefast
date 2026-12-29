import { cleanup, render, screen } from "@testing-library/react";

import { MessagesContext } from "#messages/context";
import { vi as vietnamese } from "#messages/vi";
import { Callout } from "#tags/callout";

afterEach(() => {
  cleanup();
});

describe("Callout", () => {
  it("says that it is a warning, in the language of its text", () => {
    render(<Callout title="Look out" type="warning" />);
    expect(screen.getByRole("note").textContent).toBe("Warning: Look out");
    cleanup();

    render(
      <MessagesContext value={vietnamese}>
        <Callout title="Coi chừng" type="warning" />
      </MessagesContext>,
    );
    expect(screen.getByRole("note").textContent).toBe("Cảnh báo: Coi chừng");
  });

  it("says no more than its text as a note", () => {
    render(<Callout title="Good to know">It is static.</Callout>);

    expect(screen.getByRole("note").textContent).toBe("Good to knowIt is static.");
  });
});
