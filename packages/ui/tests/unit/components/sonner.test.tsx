import type { AppearanceState, AppearanceStore, ColorScheme } from "@codefast/theme";
import { AppearanceContext } from "@codefast/theme/appearance-context";
import type { RenderResult } from "@testing-library/react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CSSProperties, ReactNode } from "react";
import { useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "#components/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "#components/popover";
import { toast, Toaster } from "#components/sonner";
import { OVERLAYS, RenameDialog } from "#tests/unit/support/overlays";

/** A store whose color scheme the test sets, standing in for `AppearanceProvider`. */
function appearanceStore(colorScheme: ColorScheme): AppearanceStore & { setColorScheme: (next: ColorScheme) => void } {
  const listeners = new Set<() => void>();
  let state: AppearanceState = {
    appearance: "automatic",
    colorScheme,
    isPending: false,
    setAppearance: async () => {},
  };

  return {
    getServerSnapshot: () => state,
    getSnapshot: () => state,
    setColorScheme: (next) => {
      state = { ...state, colorScheme: next };
      listeners.forEach((listener) => {
        listener();
      });
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
}

function toasterOf(container: HTMLElement): HTMLElement {
  const toaster = container.querySelector<HTMLElement>("[data-sonner-toaster]");
  if (toaster === null) {
    throw new Error("Toaster rendered no toast list");
  }
  return toaster;
}

function renderWithToaster(page: ReactNode): RenderResult {
  return render(
    <AppearanceContext value={appearanceStore("light")}>
      {page}
      <Toaster />
    </AppearanceContext>,
  );
}

/** Shows a toast with a button, and gives that button back. */
async function showToast(title: string, onAction: () => void = () => {}): Promise<HTMLElement> {
  act(() => {
    toast(title, { action: { label: `Undo ${title}`, onClick: onAction }, duration: Number.POSITIVE_INFINITY });
  });

  return screen.findByRole("button", { name: `Undo ${title}` });
}

/** Waits for the timers in which Sonner drops a toast, and Radix hands the focus trap back. */
async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 10);
    });
  });
}

describe("toaster", () => {
  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
    vi.restoreAllMocks();
  });

  test.each<ColorScheme>(["light", "dark"])(
    "renders toasts in the %s color scheme from @codefast/theme",
    async (scheme) => {
      const { container } = render(
        <AppearanceContext value={appearanceStore(scheme)}>
          <Toaster />
        </AppearanceContext>,
      );

      act(() => {
        toast("Saved");
      });
      await screen.findByText("Saved");

      expect(toasterOf(container)).toHaveAttribute("data-sonner-theme", scheme);
    },
  );

  test("follows a color scheme change without remounting", async () => {
    const store = appearanceStore("light");
    const { container } = render(
      <AppearanceContext value={store}>
        <Toaster />
      </AppearanceContext>,
    );

    act(() => {
      toast("Saved");
    });
    await screen.findByText("Saved");
    expect(toasterOf(container)).toHaveAttribute("data-sonner-theme", "light");

    act(() => {
      store.setColorScheme("dark");
    });

    expect(toasterOf(container)).toHaveAttribute("data-sonner-theme", "dark");
  });

  test("adds a style and an icon to its own, and lets each key be replaced", async () => {
    const { container } = render(
      <AppearanceContext value={appearanceStore("light")}>
        <Toaster
          icons={{ success: <svg data-testid="own-icon" /> }}
          style={{ "--normal-border": "red", zIndex: 40 } as CSSProperties}
        />
      </AppearanceContext>,
    );

    act(() => {
      toast.success("Saved");
      toast.info("Read this");
    });

    const saved = await screen.findByText("Saved");
    const info = await screen.findByText("Read this");
    const { style } = toasterOf(container);

    expect(saved.closest("li")).toContainElement(screen.getByTestId("own-icon"));
    expect(info.closest("li")?.querySelector("[data-icon] svg")).toHaveClass("lucide-info");
    expect(style.zIndex).toBe("40");
    expect(style.getPropertyValue("--normal-border")).toBe("red");
    expect(style.getPropertyValue("--normal-bg")).toBe("var(--popover)");
    expect(style.getPropertyValue("--normal-text")).toBe("var(--popover-foreground)");
    expect(style.getPropertyValue("--border-radius")).toBe("var(--radius)");
  });

  test("adds a class and the classes of `toastOptions` to its own", async () => {
    const { container } = render(
      <AppearanceContext value={appearanceStore("light")}>
        <Toaster
          closeButton
          className="own-toaster"
          toastOptions={{
            className: "own-item",
            classNames: {
              actionButton: "own-action",
              cancelButton: "own-cancel",
              closeButton: "own-close",
              title: "own-title",
              toast: "own-toast",
            },
          }}
        />
      </AppearanceContext>,
    );
    const button = { onClick: () => {} };

    act(() => {
      toast("Saved", { action: { ...button, label: "Undo" }, cancel: { ...button, label: "Keep" } });
    });

    const title = await screen.findByText("Saved");
    const ring = "focus-visible:outline-ring!";

    expect(toasterOf(container)).toHaveClass("toaster", "pointer-events-auto", "own-toaster");
    expect(title).toHaveClass("own-title");
    expect(title.closest("li")).toHaveClass(ring, "own-item", "own-toast");
    expect(screen.getByRole("button", { name: "Undo" })).toHaveClass(ring, "own-action");
    expect(screen.getByRole("button", { name: "Keep" })).toHaveClass(ring, "own-cancel");
    expect(screen.getByRole("button", { name: "Close toast" })).toHaveClass(ring, "own-close");
  });

  test("requires an AppearanceProvider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Toaster />)).toThrow("useAppearance must be used within an AppearanceProvider");
  });

  test("holds the stack open after a right click only while the mouse is there", async () => {
    const { container } = renderWithToaster(null);

    await showToast("Saved");

    const item = screen.getByRole("listitem");

    fireEvent.mouseMove(item);
    // The menu of a Mac takes the end of the press.
    fireEvent.pointerDown(item, { button: 2 });
    fireEvent.contextMenu(item);
    expect(item).toHaveAttribute("data-expanded", "true");

    fireEvent.mouseLeave(toasterOf(container));
    expect(item).toHaveAttribute("data-expanded", "false");
  });
});

describe("a toast over what is open", () => {
  // The page under a modal takes no presses, which the class of the toaster undoes; jsdom reads no stylesheet.
  const user = userEvent.setup({ pointerEventsCheck: 0 });

  beforeEach(() => {
    // jsdom has none, and Sonner asks for it on a press.
    vi.spyOn(Element.prototype, "setPointerCapture").mockImplementation(() => {});
  });

  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
    vi.restoreAllMocks();
  });

  describe.each(OVERLAYS)("%s", (_, Overlay) => {
    test("runs its action on a press, and leaves that open", async () => {
      const onAction = vi.fn();
      const onOpenChange = vi.fn();

      renderWithToaster(
        <Overlay open onOpenChange={onOpenChange}>
          <input aria-label="Name" />
        </Overlay>,
      );
      await user.click(screen.getByRole("textbox"));
      await user.click(await showToast("Saved", onAction));

      expect(onAction).toHaveBeenCalledTimes(1);
      await waitFor(() => {
        expect(screen.getByRole("textbox")).toHaveFocus();
      });
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    test("is reached and left by keyboard", async () => {
      const onAction = vi.fn();
      const onOpenChange = vi.fn();
      const { container } = renderWithToaster(
        <Overlay open onOpenChange={onOpenChange}>
          <input aria-label="Name" />
        </Overlay>,
      );
      const action = await showToast("Saved", onAction);

      await user.click(screen.getByRole("textbox"));
      await user.keyboard("{Alt>}[KeyT]{/Alt}");
      expect(toasterOf(container)).toHaveFocus();

      await user.tab();
      await user.tab();
      expect(action).toHaveFocus();

      await user.keyboard("{Escape}");
      await settle();
      expect(screen.getByRole("textbox")).toHaveFocus();
      expect(onOpenChange).not.toHaveBeenCalled();

      await user.keyboard("{Alt>}[KeyT]{/Alt}");
      await user.tab();
      await user.tab();
      await user.keyboard("{Enter}");
      expect(onAction).toHaveBeenCalledTimes(1);
      await waitFor(() => {
        expect(screen.getByRole("textbox")).toHaveFocus();
      });
      expect(onOpenChange).not.toHaveBeenCalled();
    });
  });

  test("leaves the focus to the dialog alone again after it", async () => {
    renderWithToaster(
      <>
        <RenameDialog open>
          <input aria-label="Name" />
        </RenameDialog>
        <button type="button">Behind</button>
      </>,
    );
    await showToast("Saved");
    await user.click(screen.getByRole("textbox"));
    await user.keyboard("{Alt>}[KeyT]{/Alt}");
    await user.tab();
    await user.keyboard("{Escape}");
    await settle();

    act(() => {
      screen.getByText("Behind").focus();
    });
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  test("leaves the dialog open on an Escape that comes at once", async () => {
    const onOpenChange = vi.fn();
    const { container } = renderWithToaster(<RenameDialog open onOpenChange={onOpenChange} />);

    await showToast("Saved");
    // In one go, so nothing is drawn between the two keys.
    act(() => {
      fireEvent.keyDown(document.body, { altKey: true, code: "KeyT" });
      fireEvent.keyDown(toasterOf(container), { code: "Escape", key: "Escape" });
    });
    await settle();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  test("sees the focus into the dialog, and not to the page behind it, when nothing had it", async () => {
    const { container } = renderWithToaster(
      <>
        <input aria-label="Behind" />
        <RenameDialog open>
          <input aria-label="Name" />
        </RenameDialog>
      </>,
    );

    await showToast("Saved");
    act(() => {
      (document.activeElement as HTMLElement).blur();
    });
    await user.keyboard("{Alt>}[KeyT]{/Alt}");
    expect(toasterOf(container)).toHaveFocus();

    await user.tab({ shift: true });
    await settle();
    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
  });

  test("gives the focus to nothing when nothing had it", async () => {
    const { container } = renderWithToaster(<RenameDialog open />);

    await showToast("Saved");
    act(() => {
      (document.activeElement as HTMLElement).blur();
    });
    await user.keyboard("{Alt>}[KeyT]{/Alt}");
    expect(toasterOf(container)).toHaveFocus();

    await user.keyboard("{Escape}");
    await settle();
    expect(document.body).toHaveFocus();
  });

  test.each<[string, (onEscapeKeyDown: () => void) => ReactNode]>([
    [
      "dialog",
      (onEscapeKeyDown) => (
        <Dialog open>
          <DialogContent aria-describedby={undefined} onEscapeKeyDown={onEscapeKeyDown}>
            <DialogTitle>Rename</DialogTitle>
            <input aria-label="Name" />
          </DialogContent>
        </Dialog>
      ),
    ],
    [
      "popover",
      (onEscapeKeyDown) => (
        <Popover open>
          <PopoverTrigger>Rename</PopoverTrigger>
          <PopoverContent onEscapeKeyDown={onEscapeKeyDown}>
            <input aria-label="Name" />
          </PopoverContent>
        </Popover>
      ),
    ],
  ])("keeps Escape from the %s's own handler", async (_, renderLayer) => {
    const onEscapeKeyDown = vi.fn();

    renderWithToaster(renderLayer(onEscapeKeyDown));
    await showToast("Saved");
    await user.keyboard("{Alt>}[KeyT]{/Alt}");
    await settle();
    await user.keyboard("{Escape}");
    await settle();
    expect(onEscapeKeyDown).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");
    expect(onEscapeKeyDown).toHaveBeenCalledTimes(1);
  });
});

describe("the focus in the toasts", () => {
  const user = userEvent.setup();

  beforeEach(() => {
    vi.spyOn(Element.prototype, "setPointerCapture").mockImplementation(() => {});
  });

  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
    vi.restoreAllMocks();
  });

  test("goes back on Escape, which collapses the stack", async () => {
    renderWithToaster(<input aria-label="Name" />);
    await showToast("Saved");
    await user.click(screen.getByRole("textbox"));
    await user.keyboard("{Alt>}[KeyT]{/Alt}");
    expect(screen.getByRole("listitem")).toHaveAttribute("data-expanded", "true");

    await user.keyboard("{Escape}");
    await settle();
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(screen.getByRole("listitem")).toHaveAttribute("data-expanded", "false");
  });

  test("collapses the stack as Tab takes it on", async () => {
    renderWithToaster(<input aria-label="Name" />);
    await showToast("Saved");
    await user.click(screen.getByRole("textbox"));
    await user.keyboard("{Alt>}[KeyT]{/Alt}");
    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", { name: "Undo Saved" })).toHaveFocus();
    expect(screen.getByRole("listitem")).toHaveAttribute("data-expanded", "true");

    await user.tab();
    await settle();
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(screen.getByRole("listitem")).toHaveAttribute("data-expanded", "false");
  });

  test("opens the stack as Tab brings it in, so that no toast goes from under it", async () => {
    renderWithToaster(<input aria-label="Name" />);
    await showToast("Saved");
    await user.click(screen.getByRole("textbox"));
    expect(screen.getByRole("listitem")).toHaveAttribute("data-expanded", "false");

    await user.tab();
    expect(screen.getByRole("listitem")).toHaveFocus();
    expect(screen.getByRole("listitem")).toHaveAttribute("data-expanded", "true");
  });

  test("goes into the dialog that an action opens, and back to the page after it", async () => {
    let openDialog = (): void => {};

    function Page() {
      const [open, setOpen] = useState(false);

      openDialog = () => {
        setOpen(true);
      };

      return (
        <>
          <input aria-label="Name" />
          <RenameDialog open={open} onOpenChange={setOpen} />
        </>
      );
    }

    renderWithToaster(<Page />);
    await user.click(screen.getByRole("textbox"));
    await user.click(
      await showToast("Deleted", () => {
        openDialog();
      }),
    );
    await settle();
    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);

    await user.keyboard("{Escape}");
    await settle();
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  test("goes back when its toast goes and others stay", async () => {
    renderWithToaster(<input aria-label="Name" />);
    await showToast("first");
    await showToast("second");
    await user.click(screen.getByRole("textbox"));
    await user.keyboard("{Alt>}[KeyT]{/Alt}");
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    await waitFor(() => {
      expect(screen.getAllByRole("listitem")).toHaveLength(1);
    });

    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  test("goes to the field that a press gives it to, not to the one before", async () => {
    renderWithToaster(
      <>
        <input aria-label="Name" />
        <input aria-label="Email" />
      </>,
    );
    await showToast("Saved");
    await user.click(screen.getByRole("textbox", { name: "Name" }));
    await user.click(screen.getByText("Saved"));
    expect(screen.getByRole("listitem")).toHaveFocus();

    await user.click(screen.getByRole("textbox", { name: "Email" }));
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveFocus();
  });

  test("stays in a toast that takes it as it is drawn", async () => {
    const reportError = vi.spyOn(console, "error").mockImplementation(() => {});

    renderWithToaster(<input aria-label="Name" />);
    await user.click(screen.getByRole("textbox"));
    act(() => {
      toast.custom(() => (
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- the focus moves while React draws the toast
        <input autoFocus aria-label="Reply" />
      ));
    });

    expect(await screen.findByRole("textbox", { name: "Reply" })).toHaveFocus();
    expect(reportError).not.toHaveBeenCalled();
  });
});
