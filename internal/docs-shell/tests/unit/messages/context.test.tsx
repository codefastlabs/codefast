import { cleanup, render, screen } from "@testing-library/react";

import { CopyButton } from "#components/code/copy-button";
import { MessagesContext } from "#messages/context";
import { vi as vietnamese } from "#messages/vi";

afterEach(() => {
  cleanup();
});

describe("useMessages", () => {
  it("reads the table a page sets, and English where none is set", () => {
    render(
      <>
        <CopyButton text="a" />
        <MessagesContext value={vietnamese}>
          <CopyButton text="b" />
        </MessagesContext>
      </>,
    );

    expect(screen.getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual([
      "Copy code",
      "Sao chép mã",
    ]);
  });
});
