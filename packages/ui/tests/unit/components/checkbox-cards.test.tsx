import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { JSX } from "react";
import { useState } from "react";

import { CheckboxCards, CheckboxCardsItem } from "#components/checkbox-cards";

function AddOnsForm({ onSend }: { readonly onSend: (addOns: Array<unknown>) => void }): JSX.Element {
  const [addOns, setAddOns] = useState<Array<string>>([]);

  return (
    <form
      aria-label="Order"
      onReset={() => {
        setAddOns([]);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        onSend(new FormData(event.currentTarget).getAll("add-ons"));
      }}
    >
      <CheckboxCards required aria-label="Add-ons" name="add-ons" value={addOns} onValueChange={setAddOns}>
        <CheckboxCardsItem value="backups">Daily backups</CheckboxCardsItem>
        <CheckboxCardsItem value="support">Priority support</CheckboxCardsItem>
      </CheckboxCards>
      <button type="submit">Send</button>
      <button type="reset">Reset</button>
    </form>
  );
}

describe("checkbox-cards", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("names each box from its card's text", () => {
    render(
      <CheckboxCards aria-label="Add-ons">
        <CheckboxCardsItem value="backups">Daily backups</CheckboxCardsItem>
      </CheckboxCards>,
    );

    expect(screen.getByRole("checkbox", { name: "Daily backups" })).toBeInTheDocument();
  });

  test("required cards hold a form back until one is checked, also after a reset", async () => {
    // A card in a form measures its box, and jsdom cannot.
    vi.stubGlobal(
      "ResizeObserver",
      class {
        disconnect(): void {}
        observe(): void {}
        unobserve(): void {}
      },
    );

    const user = userEvent.setup();
    const onSend = vi.fn();

    render(<AddOnsForm onSend={onSend} />);

    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).not.toHaveBeenCalled();

    await user.click(screen.getByText("Priority support"));
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(onSend).toHaveBeenCalledWith(["support"]);

    await user.click(screen.getByRole("button", { name: "Reset" }));
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(screen.queryAllByRole("checkbox", { checked: true })).toHaveLength(0);
    expect(onSend).toHaveBeenCalledTimes(1);
  });
});
