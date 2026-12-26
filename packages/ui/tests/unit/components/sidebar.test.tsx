import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MouseEventHandler, ReactNode } from "react";
import { renderToString } from "react-dom/server";

import {
  Sidebar,
  SidebarContent,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "#components/sidebar";
import type { SidebarProviderProps } from "#components/sidebar";
import { stubLayout } from "#tests/unit/support/layout";
import { addStylesheet } from "#tests/unit/support/stylesheet";

// A viewport the provider's media query reads: `matches` answers every query at once, which is all it asks.
function stubViewport(options: { readonly isBelowBreakpoint: boolean }): { readonly queries: Array<string> } {
  const queries: Array<string> = [];

  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => {
      queries.push(query);

      return {
        addEventListener: () => {},
        matches: options.isBelowBreakpoint,
        media: query,
        removeEventListener: () => {},
      };
    },
    writable: true,
  });

  return { queries };
}

function SidebarState(): ReactNode {
  const { isMobile, state } = useSidebar("SidebarState");

  return <output data-mobile={isMobile ? "true" : "false"} data-state={state} data-testid="sidebar-state" />;
}

function Shell({ shortcutKey }: { readonly shortcutKey?: string | false }): ReactNode {
  return (
    <SidebarProvider {...(shortcutKey === undefined ? {} : { shortcutKey })}>
      <Sidebar collapsible="icon">
        <SidebarContent>nav</SidebarContent>
      </Sidebar>
      <SidebarInset>
        <SidebarState />
        <textarea aria-label="Notes" />
        <input aria-label="Title" />
        <div aria-label="Editor" contentEditable suppressContentEditableWarning />
        <button type="button">Plain</button>
      </SidebarInset>
    </SidebarProvider>
  );
}

function sidebarState(): string | null {
  return screen.getByTestId("sidebar-state").getAttribute("data-state");
}

beforeEach(() => {
  stubViewport({ isBelowBreakpoint: false });
  // jsdom has none, and an open tooltip measures its trigger with one.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      disconnect() {}
      observe() {}
      unobserve() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.style.removeProperty("--sidebar-breakpoint");
});

describe("sidebar", () => {
  describe("keyboard shortcut", () => {
    test("toggles with ⌘B or Ctrl+B outside a text field", () => {
      render(<Shell />);

      fireEvent.keyDown(screen.getByRole("button", { name: "Plain" }), { key: "b", metaKey: true });
      expect(sidebarState()).toBe("collapsed");

      fireEvent.keyDown(document.body, { ctrlKey: true, key: "B" });
      expect(sidebarState()).toBe("expanded");
    });

    test("leaves the key to a text field, where it edits text", () => {
      render(<Shell />);

      // jsdom does not compute `isContentEditable`, which a browser derives from the attribute.
      Object.defineProperty(screen.getByLabelText("Editor"), "isContentEditable", { value: true });

      for (const label of ["Notes", "Title", "Editor"]) {
        fireEvent.keyDown(screen.getByLabelText(label), { key: "b", metaKey: true });
        expect(sidebarState()).toBe("expanded");
      }
    });

    test("leaves the key to a handler that already took it", () => {
      render(<Shell />);

      // Stands in for an editor that binds ⌘B itself; the element is not editable, so only the handled event stops it.
      const target = screen.getByRole("button", { name: "Plain" });
      target.addEventListener("keydown", (event) => {
        event.preventDefault();
      });
      fireEvent.keyDown(target, { key: "b", metaKey: true });

      expect(sidebarState()).toBe("expanded");
    });

    test("ignores IME composition, auto-repeat, and other modifier chords", () => {
      render(<Shell />);

      const target = screen.getByRole("button", { name: "Plain" });
      const chords = [
        { isComposing: true, key: "b", metaKey: true },
        { key: "b", metaKey: true, repeat: true },
        { key: "b", metaKey: true, shiftKey: true },
        { altKey: true, key: "b", metaKey: true },
        { key: "b" },
      ];

      for (const chord of chords) {
        fireEvent.keyDown(target, chord);
        expect(sidebarState()).toBe("expanded");
      }
    });

    test("uses the key shortcutKey names", () => {
      render(<Shell shortcutKey="j" />);

      const target = screen.getByRole("button", { name: "Plain" });
      fireEvent.keyDown(target, { key: "b", metaKey: true });
      expect(sidebarState()).toBe("expanded");

      fireEvent.keyDown(target, { key: "j", metaKey: true });
      expect(sidebarState()).toBe("collapsed");
    });

    test("lets the first of several providers keep the key on every press", () => {
      render(
        <>
          <SidebarProvider>
            <SidebarState />
          </SidebarProvider>
          <SidebarProvider>
            <SidebarState />
          </SidebarProvider>
        </>,
      );

      const [first, second] = screen.getAllByTestId("sidebar-state");

      fireEvent.keyDown(document.body, { key: "b", metaKey: true });
      expect(first).toHaveAttribute("data-state", "collapsed");
      expect(second).toHaveAttribute("data-state", "expanded");

      fireEvent.keyDown(document.body, { key: "b", metaKey: true });
      expect(first).toHaveAttribute("data-state", "expanded");
      expect(second).toHaveAttribute("data-state", "expanded");
    });

    test("listens for nothing when shortcutKey is false", () => {
      render(<Shell shortcutKey={false} />);

      fireEvent.keyDown(screen.getByRole("button", { name: "Plain" }), { key: "b", metaKey: true });

      expect(sidebarState()).toBe("expanded");
    });
  });

  describe("open state", () => {
    function StateShell(props: Pick<SidebarProviderProps, "defaultOpen" | "onOpenChange" | "open">): ReactNode {
      return (
        <SidebarProvider {...props}>
          <SidebarState />
          <SidebarTrigger />
        </SidebarProvider>
      );
    }

    test("keeps its own state while onOpenChange listens to it", async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      render(<StateShell onOpenChange={onOpenChange} />);

      await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));
      expect(sidebarState()).toBe("collapsed");

      await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));
      expect(sidebarState()).toBe("expanded");
      expect(onOpenChange.mock.calls).toEqual([[false], [true]]);
    });

    test("leaves the state to the app when it passes open", async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      const { rerender } = render(<StateShell open onOpenChange={onOpenChange} />);

      await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));
      expect(onOpenChange.mock.calls).toEqual([[false]]);
      expect(sidebarState()).toBe("expanded");

      rerender(<StateShell open={false} onOpenChange={onOpenChange} />);
      expect(sidebarState()).toBe("collapsed");
    });

    test("writes each toggle to the cookie, whoever keeps the state", async () => {
      const user = userEvent.setup();
      const { unmount } = render(<StateShell defaultOpen={false} />);

      await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));
      expect(document.cookie).toContain("sidebar_state=true");
      unmount();

      render(<StateShell open />);
      await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));
      expect(document.cookie).toContain("sidebar_state=false");
    });
  });

  describe("breakpoint", () => {
    test("matches the preset's default breakpoint when the page defines none", () => {
      const { queries } = stubViewport({ isBelowBreakpoint: false });

      render(<Shell />);

      expect(queries).toContain("(width < 48rem)");
    });

    test("matches the breakpoint the stylesheet resolved", () => {
      document.documentElement.style.setProperty("--sidebar-breakpoint", "40rem");
      const { queries } = stubViewport({ isBelowBreakpoint: false });

      render(<Shell />);

      expect(queries).toContain("(width < 40rem)");
      expect(queries).not.toContain("(width < 48rem)");
    });

    test("switches to the sheet below the breakpoint", () => {
      stubViewport({ isBelowBreakpoint: true });

      const { container } = render(<Shell />);

      expect(screen.getByTestId("sidebar-state")).toHaveAttribute("data-mobile", "true");
      expect(container.querySelector('[data-slot="sidebar-container"]')).toBeNull();
    });

    test("hydrates a phone without a mismatch, then switches to the sheet", async () => {
      const container = document.createElement("div");
      container.innerHTML = renderToString(<Shell />);
      document.body.append(container);
      stubViewport({ isBelowBreakpoint: true });
      const onRecoverableError = vi.fn();

      await act(async () => {
        render(<Shell />, { container, hydrate: true, onRecoverableError });
        await Promise.resolve();
      });

      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(screen.getByTestId("sidebar-state")).toHaveAttribute("data-mobile", "true");
      container.remove();
    });
  });

  describe("mobile sheet", () => {
    function MobileShell({ mobileTitle }: { readonly mobileTitle?: string }): ReactNode {
      return (
        <SidebarProvider>
          <Sidebar {...(mobileTitle === undefined ? {} : { mobileTitle })}>
            <SidebarContent>nav</SidebarContent>
          </Sidebar>
          <SidebarInset>
            <SidebarTrigger />
          </SidebarInset>
        </SidebarProvider>
      );
    }

    test("names the sheet in English by default, with no filler description", async () => {
      stubViewport({ isBelowBreakpoint: true });
      const user = userEvent.setup();
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      render(<MobileShell />);

      await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));

      const sheet = screen.getByRole("dialog", { name: "Sidebar" });
      expect(sheet).not.toHaveAttribute("aria-describedby");
      expect(warn).not.toHaveBeenCalledWith(expect.stringContaining("Missing `Description`"));
      warn.mockRestore();
    });

    test("takes the sheet's name from mobileTitle", async () => {
      stubViewport({ isBelowBreakpoint: true });
      const user = userEvent.setup();
      render(<MobileShell mobileTitle="Điều hướng" />);

      await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));

      expect(screen.getByRole("dialog", { name: "Điều hướng" })).toBeInTheDocument();
    });

    function MenuShell(): ReactNode {
      return (
        <SidebarProvider>
          <Sidebar>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Inbox">Inbox</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </Sidebar>
          <SidebarInset>
            <SidebarTrigger />
          </SidebarInset>
        </SidebarProvider>
      );
    }

    test("closes on the first Escape while a menu button with a tooltip has the focus", async () => {
      stubViewport({ isBelowBreakpoint: true });
      const user = userEvent.setup();
      render(<MenuShell />);

      await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));
      expect(screen.getByRole("button", { name: "Inbox" })).toHaveFocus();
      await user.keyboard("{Escape}");

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    test("returns the focus to the button that opened it", async () => {
      stubViewport({ isBelowBreakpoint: true });
      const user = userEvent.setup();
      render(<MenuShell />);
      const trigger = screen.getByRole("button", { name: "Toggle Sidebar" });

      await user.click(trigger);
      await user.keyboard("{Escape}");

      await waitFor(() => expect(trigger).toHaveFocus());
    });

    test("returns the focus in a browser that does not focus a clicked button", async () => {
      stubViewport({ isBelowBreakpoint: true });
      const user = userEvent.setup();
      render(<MenuShell />);
      const trigger = screen.getByRole("button", { name: "Toggle Sidebar" });

      // `fireEvent` clicks without moving the focus, as Safari does.
      fireEvent.click(trigger);
      await user.keyboard("{Escape}");

      await waitFor(() => expect(trigger).toHaveFocus());
    });

    test("returns the focus to an SVG element that had it", async () => {
      stubViewport({ isBelowBreakpoint: true });
      const user = userEvent.setup();
      render(
        <>
          <svg>
            <a aria-label="March" data-testid="bar" href="#march" />
          </svg>
          <MenuShell />
        </>,
      );
      act(() => screen.getByTestId("bar").focus());
      expect(screen.getByTestId("bar")).toHaveFocus();

      await user.keyboard("{Control>}b{/Control}");
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      await user.keyboard("{Escape}");

      await waitFor(() => expect(screen.getByTestId("bar")).toHaveFocus());
    });
  });

  describe("menu button tooltip", () => {
    function DockedShell({ hidden }: { readonly hidden?: boolean }): ReactNode {
      return (
        <SidebarProvider>
          <Sidebar collapsible="icon">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip={hidden === undefined ? "Go to Inbox" : { children: "Go to Inbox", hidden }}>
                  Inbox
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </Sidebar>
          <SidebarInset>
            <SidebarTrigger />
          </SidebarInset>
        </SidebarProvider>
      );
    }

    test("opens only while the sidebar is collapsed", async () => {
      const user = userEvent.setup();
      render(<DockedShell />);
      const inbox = screen.getByRole("button", { name: "Inbox" });

      act(() => inbox.focus());
      expect(inbox).not.toHaveAttribute("aria-describedby");
      act(() => inbox.blur());

      await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
      // A focus that a script moves after a press opens no tooltip; one that a key moves does.
      await user.tab({ shift: true });

      expect(inbox).toHaveFocus();
      expect(screen.getByRole("tooltip")).toHaveTextContent("Go to Inbox");
    });

    test("closes with the expansion, and stays closed when the sidebar collapses again", () => {
      render(<DockedShell />);
      const inbox = screen.getByRole("button", { name: "Inbox" });
      const trigger = screen.getByRole("button", { name: "Toggle Sidebar" });

      fireEvent.click(trigger);
      act(() => inbox.focus());
      expect(screen.getByRole("tooltip")).toBeInTheDocument();
      fireEvent.click(trigger);
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
      act(() => inbox.blur());
      fireEvent.click(trigger);

      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    });

    test("keeps `hidden: false` as the way to show it beside an expanded sidebar", () => {
      render(<DockedShell hidden={false} />);

      act(() => screen.getByRole("button", { name: "Inbox" }).focus());

      expect(screen.getByRole("tooltip")).toBeInTheDocument();
    });
  });

  describe("side", () => {
    // jsdom lays nothing out, so the classes stand in for the edge: logical ones follow the reading direction, as the
    // space the sidebar reserves and its phone sheet do.
    test("docks to the edge the reading direction gives each side", () => {
      const { container } = render(
        <SidebarProvider>
          <Sidebar>
            <SidebarRail />
          </Sidebar>
        </SidebarProvider>,
      );

      const panel = container.querySelector('[data-slot="sidebar-container"]');
      const rail = container.querySelector('[data-slot="sidebar-rail"]');

      expect(panel).toHaveClass("data-side-left:inset-s-0", "data-side-right:inset-e-0");
      expect(panel).toHaveClass("group-data-side-left:border-e", "group-data-side-right:border-s");
      expect(rail).toHaveClass("group-data-side-left:-inset-e-4", "group-data-side-right:inset-s-0");

      for (const element of [panel, rail]) {
        expect(element?.className).not.toMatch(/:-?(?:left|right|border-l|border-r)(?:-|\s|$)/);
      }
    });
  });

  // jsdom applies no stylesheet, so the classes stand in for what they hide and draw.
  describe("content", () => {
    test("is a Tab stop while it overflows with text alone", () => {
      const layout = stubLayout({ scrollHeight: 900 });

      render(<Shell />);
      layout.report();

      expect(screen.getByText("nav")).toHaveAttribute("tabindex", "0");
    });
  });

  describe("collapsed out of view", () => {
    test("hides the panel, which takes its buttons out of the Tab order, and keeps the rail", async () => {
      const user = userEvent.setup();
      const { container } = render(
        <SidebarProvider>
          <Sidebar>
            <SidebarContent>nav</SidebarContent>
            <SidebarRail />
          </Sidebar>
          <SidebarTrigger />
        </SidebarProvider>,
      );
      const sidebar = container.querySelector('[data-slot="sidebar"]');

      expect(sidebar).toHaveAttribute("data-collapsible", "");
      await user.click(screen.getAllByRole("button", { name: "Toggle Sidebar" }).at(-1) ?? container);
      expect(sidebar).toHaveAttribute("data-collapsible", "offcanvas");

      expect(container.querySelector('[data-slot="sidebar-inner"]')).toHaveClass(
        "group-data-[collapsible=offcanvas]:invisible",
      );
      expect(container.querySelector('[data-slot="sidebar-rail"]')).toHaveClass(
        "group-data-[collapsible=offcanvas]:visible",
      );
    });
  });

  describe.each([
    ["SidebarTrigger", SidebarTrigger],
    ["SidebarRail", SidebarRail],
  ])("an onClick of the app's on %s", (_, ToggleButton) => {
    async function clickWith(onClick: MouseEventHandler<HTMLButtonElement>): Promise<string | null> {
      const user = userEvent.setup();
      render(
        <SidebarProvider>
          <ToggleButton onClick={onClick} />
          <SidebarState />
        </SidebarProvider>,
      );

      await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));

      return sidebarState();
    }

    test("runs beside the toggling", async () => {
      const onClick = vi.fn();

      expect(await clickWith(onClick)).toBe("collapsed");
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    test("stops the toggling with preventDefault", async () => {
      expect(
        await clickWith((event) => {
          event.preventDefault();
        }),
      ).toBe("expanded");
    });
  });

  describe("inset", () => {
    test("reads the variant of a sidebar after the page, which `peer` does not see", () => {
      render(
        <SidebarProvider>
          <SidebarInset>Page</SidebarInset>
          <Sidebar side="right" variant="inset">
            <SidebarContent>nav</SidebarContent>
          </Sidebar>
        </SidebarProvider>,
      );
      const page = screen.getByRole("main");

      expect(page.nextElementSibling).toHaveAttribute("data-slot", "sidebar");
      expect(page.nextElementSibling).toHaveAttribute("data-variant", "inset");
      expect(page.nextElementSibling).toHaveAttribute("data-state", "expanded");
      expect(page).toHaveClass(
        "sidebar:has-[~[data-slot=sidebar][data-variant=inset]]:m-2",
        "sidebar:has-[~[data-slot=sidebar][data-variant=inset]]:me-0",
        "sidebar:has-[~[data-slot=sidebar][data-variant=inset]]:rounded-xl",
        "sidebar:has-[~[data-slot=sidebar][data-variant=inset][data-state=collapsed]]:me-2",
      );
    });
  });

  describe("props", () => {
    function PropsShell(): ReactNode {
      return (
        <SidebarProvider>
          <Sidebar className="custom-class" id="app-sidebar" style={{ color: "red" }}>
            <SidebarContent>nav</SidebarContent>
          </Sidebar>
          <SidebarInset>
            <SidebarTrigger />
          </SidebarInset>
        </SidebarProvider>
      );
    }

    test("docked, className styles the container alone", () => {
      stubViewport({ isBelowBreakpoint: false });
      const { container } = render(<PropsShell />);

      expect(container.querySelectorAll(".custom-class")).toHaveLength(1);
      expect(container.querySelector('[data-slot="sidebar-container"]')).toHaveClass("custom-class");
    });

    test("as a sheet, props reach the panel and style keeps its width", async () => {
      stubViewport({ isBelowBreakpoint: true });
      const user = userEvent.setup();
      render(<PropsShell />);

      await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));

      const sheet = screen.getByRole("dialog");
      expect(sheet).toHaveAttribute("id", "app-sidebar");
      expect(sheet.style.color).toBe("red");
      expect(sheet.style.getPropertyValue("--sidebar-width")).toBe("18rem");
    });
  });

  test("the inset is the page's main, or the child it is given in a layout that has one", () => {
    const { rerender } = render(<SidebarInset>Page</SidebarInset>);

    expect(screen.getByRole("main")).toHaveTextContent("Page");

    rerender(
      <SidebarInset asChild>
        <div>Page</div>
      </SidebarInset>,
    );

    expect(screen.queryByRole("main")).toBeNull();
    expect(screen.getByText("Page")).toHaveAttribute("data-slot", "sidebar-inset");
  });

  // Last in the file: jsdom reads no media query, so with the stylesheet a docked sidebar stays hidden.
  describe("the color around the page", () => {
    beforeAll(addStylesheet);

    function colorAround(children: ReactNode): string {
      const { container, unmount } = render(<SidebarProvider>{children}</SidebarProvider>);
      const color = getComputedStyle(container.querySelector('[data-slot="sidebar-wrapper"]')!).backgroundColor;

      unmount();

      return color;
    }

    test("is the sidebar's for an inset sidebar, not for a part of the app that calls itself inset", () => {
      const plain = colorAround(<Sidebar />);

      expect(colorAround(<Sidebar variant="inset" />)).not.toBe(plain);
      expect(
        colorAround(
          <>
            <Sidebar />
            <SidebarInset>
              <div data-variant="inset" />
            </SidebarInset>
          </>,
        ),
      ).toBe(plain);
    });
  });
});
