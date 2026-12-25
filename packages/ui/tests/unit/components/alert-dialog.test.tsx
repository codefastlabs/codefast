import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogBody,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "#components/alert-dialog";
import { stubLayout } from "#tests/unit/support/layout";

describe("alert dialog", () => {
  test("starts on Cancel, and takes Tab to a body whose text is taller than its box", async () => {
    const layout = stubLayout({ scrollHeight: 900 });
    const user = userEvent.setup();

    render(
      <AlertDialog open>
        <AlertDialogContent>
          <AlertDialogTitle>Delete the workspace</AlertDialogTitle>
          <AlertDialogDescription>Everything in this list goes with it.</AlertDialogDescription>
          <AlertDialogBody>Twelve projects.</AlertDialogBody>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>,
    );
    layout.report();

    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();

    await user.tab({ shift: true });

    expect(screen.getByText("Twelve projects.")).toHaveFocus();
  });
});
