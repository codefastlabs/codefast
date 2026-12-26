import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Button } from "#components/button";
import type { ButtonProps } from "#components/button";

const VARIANTS = ["default", "destructive", "ghost", "link", "outline", "secondary"] as const;

/** The classes a button answers the pointer with. */
function answersOf({ children = "Save", ...props }: ButtonProps): ReadonlyArray<string> {
  const { unmount } = render(<Button {...props}>{children}</Button>);
  const answers = [...screen.getByText("Save").classList].filter((name) => /(?:^|:)(?:active|hover):/.test(name));

  unmount();

  return answers;
}

describe("button", () => {
  describe("with aria-disabled", () => {
    test.each(VARIANTS)("does not answer the pointer as %s", (variant) => {
      expect(answersOf({ variant })).not.toEqual([]);
      expect(answersOf({ "aria-disabled": false, variant })).toEqual(answersOf({ variant }));
      expect(answersOf({ "aria-disabled": true, variant })).toEqual([]);
      expect(answersOf({ "aria-disabled": "true", variant })).toEqual([]);
    });

    test("does not answer it on an element of the app's own either", () => {
      expect(answersOf({ "aria-disabled": true, asChild: true, children: <a href="#plans">Save</a> })).toEqual([]);
    });

    test("keeps what the app itself asks for", () => {
      expect(answersOf({ "aria-disabled": true, className: "hover:cursor-not-allowed" })).toEqual([
        "hover:cursor-not-allowed",
      ]);
    });

    test("still takes the focus and tells the app of a press", async () => {
      const onClick = vi.fn();

      render(
        <Button aria-disabled onClick={onClick}>
          Save
        </Button>,
      );
      await userEvent.tab();
      await userEvent.keyboard("{Enter}");

      expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });
});
