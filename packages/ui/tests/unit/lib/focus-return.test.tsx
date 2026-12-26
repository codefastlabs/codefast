import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { JSX, ReactNode } from "react";
import { StrictMode, useState } from "react";

import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogTitle } from "#components/alert-dialog";
import { CommandDialog } from "#components/command";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "#components/context-menu";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "#components/dialog";
import { Drawer, DrawerContent, DrawerTitle } from "#components/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "#components/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "#components/popover";
import { Sheet, SheetContent, SheetTitle } from "#components/sheet";

interface OverlayProps {
  readonly children?: ReactNode;
  readonly onCloseAutoFocus?: ((event: Event) => void) | undefined;
  readonly onOpenChange?: (open: boolean) => void;
  readonly open?: boolean;
}

function RenameDialog({ children, onCloseAutoFocus, ...root }: OverlayProps): JSX.Element {
  return (
    <Dialog {...root}>
      <DialogContent aria-describedby={undefined} onCloseAutoFocus={onCloseAutoFocus}>
        <DialogTitle>Rename</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** The parts that give the focus back, each with a title and what a test puts in it. */
const OVERLAYS: ReadonlyArray<[string, (props: OverlayProps) => JSX.Element]> = [
  ["Dialog", RenameDialog],
  [
    "AlertDialog",
    ({ children, onCloseAutoFocus, ...root }) => (
      <AlertDialog {...root}>
        <AlertDialogContent aria-describedby={undefined} onCloseAutoFocus={onCloseAutoFocus}>
          <AlertDialogTitle>Rename</AlertDialogTitle>
          {children}
          <AlertDialogCancel>Cancel</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    ),
  ],
  [
    "Drawer",
    ({ children, onCloseAutoFocus, ...root }) => (
      <Drawer {...root}>
        {/* jsdom plays no animation, so Vaul's would never end. */}
        <DrawerContent
          aria-describedby={undefined}
          style={{ animationName: "none" }}
          onCloseAutoFocus={onCloseAutoFocus}
        >
          <DrawerTitle>Rename</DrawerTitle>
          {children}
        </DrawerContent>
      </Drawer>
    ),
  ],
  [
    "Sheet",
    ({ children, onCloseAutoFocus, ...root }) => (
      <Sheet {...root}>
        <SheetContent aria-describedby={undefined} onCloseAutoFocus={onCloseAutoFocus}>
          <SheetTitle>Rename</SheetTitle>
          {children}
        </SheetContent>
      </Sheet>
    ),
  ],
];

interface PageProps {
  /** Draws what opens the overlay from state. */
  readonly children: (openOverlay: () => void) => ReactNode;
  /** What the overlay holds, given the way to close it. */
  readonly inside?: (closeOverlay: () => void) => ReactNode;
  readonly onCloseAutoFocus?: (event: Event) => void;
  readonly Overlay?: (props: OverlayProps) => JSX.Element;
}

function Page({ children, inside, onCloseAutoFocus, Overlay = RenameDialog }: PageProps): JSX.Element {
  const [open, setOpen] = useState(false);

  return (
    <>
      {children(() => {
        setOpen(true);
      })}
      <Overlay open={open} onCloseAutoFocus={onCloseAutoFocus} onOpenChange={setOpen}>
        {inside?.(() => {
          setOpen(false);
        }) ?? <input aria-label="Name" />}
      </Overlay>
    </>
  );
}

/** Finds a button also while a modal hides the page behind it. */
function button(name: string): HTMLElement {
  return screen.getByRole("button", { hidden: true, name });
}

/** Finds the open overlay that the focus is in. */
function focusedOverlay(): Element | null | undefined {
  return document.activeElement?.closest("[role=dialog], [role=alertdialog]");
}

/** Waits for the timer in which Radix lets go of the focus of an overlay it has closed. */
async function waitForClose(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 10);
    });
  });
}

async function pressEscape(): Promise<void> {
  await userEvent.keyboard("{Escape}");
  await waitForClose();
}

describe.each(OVERLAYS)("the focus after a %s closes", (_, Overlay) => {
  test("goes back to the button that opened it from state", async () => {
    render(
      <Page Overlay={Overlay}>
        {(openOverlay) => (
          <button type="button" onClick={openOverlay}>
            Rename file
          </button>
        )}
      </Page>,
    );
    await userEvent.click(button("Rename file"));
    expect(focusedOverlay()).toBeInTheDocument();

    await pressEscape();
    expect(button("Rename file")).toHaveFocus();
  });

  test("goes to the button of the menu whose item opened it", async () => {
    render(
      <Page Overlay={Overlay}>
        {(openOverlay) => (
          <DropdownMenu>
            <DropdownMenuTrigger>File</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={openOverlay}>Rename</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </Page>,
    );
    await userEvent.click(button("File"));
    await userEvent.click(screen.getByRole("menuitem"));
    expect(focusedOverlay()).toBeInTheDocument();

    await pressEscape();
    expect(button("File")).toHaveFocus();
  });

  test("goes where the app's own handler puts it", async () => {
    const onCloseAutoFocus = vi.fn((event: Event) => {
      event.preventDefault();
      button("Rename folder").focus();
    });

    render(
      <Page Overlay={Overlay} onCloseAutoFocus={onCloseAutoFocus}>
        {(openOverlay) => (
          <>
            <button type="button" onClick={openOverlay}>
              Rename file
            </button>
            <button type="button">Rename folder</button>
          </>
        )}
      </Page>,
    );
    await userEvent.click(button("Rename file"));

    await pressEscape();
    expect(button("Rename folder")).toHaveFocus();
    expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);
  });
});

describe("the focus after a dialog closes", () => {
  test("goes back to the field that had it when a shortcut opened the dialog", async () => {
    render(
      <Page>
        {(openOverlay) => (
          <textarea
            aria-label="Draft"
            onKeyDown={(event) => {
              if (event.key === "F2") {
                openOverlay();
              }
            }}
          />
        )}
      </Page>,
    );
    act(() => {
      screen.getByRole("textbox", { name: "Draft" }).focus();
    });
    await userEvent.keyboard("{F2}");
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();

    await pressEscape();
    expect(screen.getByRole("textbox", { name: "Draft" })).toHaveFocus();
  });

  test("goes back too from a field with `autoFocus`, which Radix leaves the focus to", async () => {
    render(
      <Page
        inside={() => (
          <>
            <button type="button">First</button>
            {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- where the focus goes from it is what this tests */}
            <input autoFocus aria-label="Name" />
          </>
        )}
      >
        {(openOverlay) => (
          <button type="button" onClick={openOverlay}>
            Rename file
          </button>
        )}
      </Page>,
    );
    await userEvent.click(button("Rename file"));
    expect(screen.getByRole("textbox")).toHaveFocus();

    await pressEscape();
    expect(button("Rename file")).toHaveFocus();
  });

  test("goes back under StrictMode, which closes and opens the dialog once more as it mounts", async () => {
    render(
      <StrictMode>
        <Page>
          {(openOverlay) => (
            <button type="button" onClick={openOverlay}>
              Rename file
            </button>
          )}
        </Page>
      </StrictMode>,
    );
    await userEvent.click(button("Rename file"));
    await waitForClose();
    expect(screen.getByRole("textbox")).toHaveFocus();

    await pressEscape();
    expect(button("Rename file")).toHaveFocus();
  });

  test("goes to the trigger part and nowhere else, whatever had it when the dialog opened", async () => {
    const onFocus = vi.fn();

    render(
      <Dialog>
        <DialogTrigger>Rename file</DialogTrigger>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Rename</DialogTitle>
        </DialogContent>
        <input aria-label="Draft" onFocus={onFocus} />
      </Dialog>,
    );
    act(() => {
      screen.getByRole("textbox").focus();
    });
    fireEvent.click(button("Rename file"));
    await pressEscape();

    expect(button("Rename file")).toHaveFocus();
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  test("stays where the app's own handler puts it without preventing anything", async () => {
    render(
      <Page
        onCloseAutoFocus={() => {
          button("Rename folder").focus();
        }}
      >
        {(openOverlay) => (
          <>
            <button type="button" onClick={openOverlay}>
              Rename file
            </button>
            <button type="button">Rename folder</button>
          </>
        )}
      </Page>,
    );
    await userEvent.click(button("Rename file"));

    await pressEscape();
    expect(button("Rename folder")).toHaveFocus();
  });

  test("goes nowhere once the app's own handler prevents it", async () => {
    const onCloseAutoFocus = vi.fn((event: Event) => {
      event.preventDefault();
    });

    render(
      <Page onCloseAutoFocus={onCloseAutoFocus}>
        {(openOverlay) => (
          <button type="button" onClick={openOverlay}>
            Rename file
          </button>
        )}
      </Page>,
    );
    await userEvent.click(button("Rename file"));
    await pressEscape();

    expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);
    expect(document.body).toHaveFocus();
  });

  describe("opened from a menu", () => {
    test("goes to the button of the menu from an item of a submenu", async () => {
      render(
        <Page>
          {(openOverlay) => (
            <DropdownMenu>
              <DropdownMenuTrigger>File</DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>More</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem onSelect={openOverlay}>Rename</DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </Page>,
      );
      await userEvent.click(button("File"));
      await userEvent.keyboard("{ArrowDown}{ArrowRight}{Enter}");
      expect(screen.getByRole("textbox")).toHaveFocus();

      await pressEscape();
      expect(button("File")).toHaveFocus();
    });

    /** Draws a menu that stays open under the dialog until the dialog closes it. */
    function KeptMenuPage({ label, modal = false }: { label?: string; modal?: boolean }): JSX.Element {
      const [isMenuOpen, setIsMenuOpen] = useState(false);

      return (
        <Page
          inside={() => (
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
              }}
            >
              Close the menu
            </button>
          )}
        >
          {(openOverlay) => (
            <DropdownMenu
              modal={modal}
              open={isMenuOpen}
              onOpenChange={(isOpen) => {
                setIsMenuOpen((wasOpen) => wasOpen || isOpen);
              }}
            >
              <DropdownMenuTrigger>File</DropdownMenuTrigger>
              <DropdownMenuContent {...(label === undefined ? {} : { "aria-labelledby": "label" })}>
                <DropdownMenuLabel id="label">{label}</DropdownMenuLabel>
                <DropdownMenuItem onSelect={openOverlay}>Rename</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </Page>
      );
    }

    test("goes to the button that names the menu, though it never had it", async () => {
      render(<KeptMenuPage />);
      await userEvent.click(button("File"));
      await userEvent.click(screen.getByRole("menuitem"));
      await userEvent.click(button("Close the menu"));
      expect(screen.queryByRole("menu", { hidden: true })).not.toBeInTheDocument();

      await pressEscape();
      expect(button("File")).toHaveFocus();
    });

    test("goes back to the item while the menu is still open", async () => {
      render(<KeptMenuPage />);
      await userEvent.click(button("File"));
      await userEvent.click(screen.getByRole("menuitem"));

      await pressEscape();
      expect(screen.getByRole("menuitem")).toHaveFocus();
    });

    test("goes to the button of a menu that a label of its own names", async () => {
      render(<KeptMenuPage modal label="Actions" />);
      await userEvent.click(button("File"));
      await userEvent.click(screen.getByRole("menuitem"));
      await userEvent.click(button("Close the menu"));
      await waitForClose();
      expect(button("Close the menu")).toHaveFocus();

      await pressEscape();
      expect(button("File")).toHaveFocus();
    });

    test("goes back to what had it before a context menu", async () => {
      render(
        <Page>
          {(openOverlay) => (
            <ContextMenu>
              <ContextMenuTrigger asChild>
                <button type="button">report.pdf</button>
              </ContextMenuTrigger>
              <ContextMenuContent>
                <ContextMenuItem onSelect={openOverlay}>Rename</ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          )}
        </Page>,
      );
      act(() => {
        button("report.pdf").focus();
      });
      fireEvent.contextMenu(button("report.pdf"));
      await userEvent.click(screen.getByRole("menuitem"));
      expect(screen.getByRole("textbox")).toHaveFocus();

      await pressEscape();
      expect(button("report.pdf")).toHaveFocus();
    });
  });

  test.each([
    ["the click in it closed", true],
    ["the dialog closed by taking the focus", false],
  ])("goes to the button of a popover that %s", async (_, isClosedByClick) => {
    const onFocus = vi.fn();

    function PopoverPage(): JSX.Element {
      const [isPopoverOpen, setIsPopoverOpen] = useState(false);

      return (
        <Page>
          {(openOverlay) => (
            <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
              <PopoverTrigger>Team</PopoverTrigger>
              <PopoverContent onFocus={onFocus}>
                <button
                  type="button"
                  onClick={() => {
                    setIsPopoverOpen(!isClosedByClick);
                    openOverlay();
                  }}
                >
                  New team
                </button>
              </PopoverContent>
            </Popover>
          )}
        </Page>
      );
    }

    render(<PopoverPage />);
    await userEvent.click(button("Team"));
    expect(onFocus).toHaveBeenCalled();

    await userEvent.click(button("New team"));
    expect(screen.queryByRole("button", { hidden: true, name: "New team" })).not.toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveFocus();

    await pressEscape();
    expect(button("Team")).toHaveFocus();
  });

  test("goes to what opened the palette whose command opened the dialog", async () => {
    function PalettePage(): JSX.Element {
      const [isPaletteOpen, setIsPaletteOpen] = useState(false);

      return (
        <Page>
          {(openOverlay) => (
            <>
              <button
                type="button"
                onClick={() => {
                  setIsPaletteOpen(true);
                }}
              >
                Search
              </button>
              <CommandDialog open={isPaletteOpen} onOpenChange={setIsPaletteOpen}>
                <button
                  type="button"
                  onClick={() => {
                    setIsPaletteOpen(false);
                    openOverlay();
                  }}
                >
                  Rename file
                </button>
              </CommandDialog>
            </>
          )}
        </Page>
      );
    }

    render(<PalettePage />);
    await userEvent.click(button("Search"));
    await userEvent.click(button("Rename file"));
    expect(screen.getByRole("textbox")).toHaveFocus();

    await pressEscape();
    expect(button("Search")).toHaveFocus();
  });

  describe("opened from another dialog", () => {
    /** Draws a list of files in a dialog, and a dialog over it that a file opens. */
    function NestedPage({ isRemoved = false }: { isRemoved?: boolean }): JSX.Element {
      const [isListOpen, setIsListOpen] = useState(false);
      const [isListed, setIsListed] = useState(true);

      return (
        <Page
          inside={(closeOverlay) => (
            <button
              type="button"
              onClick={() => {
                setIsListed(!isRemoved);
                closeOverlay();
              }}
            >
              Done
            </button>
          )}
        >
          {(openOverlay) => (
            <>
              <button
                type="button"
                onClick={() => {
                  setIsListOpen(true);
                }}
              >
                All files
              </button>
              <Dialog open={isListOpen} onOpenChange={setIsListOpen}>
                <DialogContent aria-describedby={undefined} data-testid="list">
                  <DialogTitle>Files</DialogTitle>
                  {isListed ? (
                    <button type="button" onClick={openOverlay}>
                      report.pdf
                    </button>
                  ) : null}
                </DialogContent>
              </Dialog>
            </>
          )}
        </Page>
      );
    }

    test("goes back to the button in it, and then to the one that opened that dialog", async () => {
      render(<NestedPage />);
      await userEvent.click(button("All files"));
      await userEvent.click(button("report.pdf"));
      await pressEscape();
      expect(button("report.pdf")).toHaveFocus();

      await pressEscape();
      expect(button("All files")).toHaveFocus();
    });

    test("goes to that dialog once the button is gone", async () => {
      render(<NestedPage isRemoved />);
      await userEvent.click(button("All files"));
      await userEvent.click(button("report.pdf"));
      await userEvent.click(button("Done"));
      await waitForClose();

      expect(screen.getByTestId("list")).toHaveFocus();
    });
  });

  test("goes back without scrolling to a button that has left the window since", async () => {
    render(
      <Page>
        {(openOverlay) => (
          <button type="button" onClick={openOverlay}>
            Rename file
          </button>
        )}
      </Page>,
    );
    await userEvent.click(button("Rename file"));

    const focus = vi.spyOn(button("Rename file"), "focus");

    await pressEscape();

    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
  });
});
