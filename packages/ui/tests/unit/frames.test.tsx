import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

import { act, fireEvent, render, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Bar, BarChart, XAxis } from "recharts";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "#components/accordion";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "#components/chart";
import { Checkbox } from "#components/checkbox";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "#components/drawer";
import { InputGroup, InputGroupAddon, InputGroupInput } from "#components/input-group";
import { Label } from "#components/label";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "#components/navigation-menu";
import { SidebarProvider, SidebarTrigger } from "#components/sidebar";
import { toast, Toaster } from "#components/sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#components/tabs";
import { stubLayout } from "#tests/unit/support/layout";

const SOURCE = join(import.meta.dirname, "../../src");

/** The names that the language has on its own, without a page. */
const LANGUAGE = new Set(runInNewContext("Object.getOwnPropertyNames(globalThis)") as ReadonlyArray<string>);

/** Draws parts into a frame, whose page, window and classes are not those of the script, and gives what a test asks. */
function renderInFrame(draw: (page: Document) => ReactNode) {
  const frame = document.body.appendChild(document.createElement("iframe"));
  const page = frame.contentDocument;
  const view = page?.defaultView;

  if (!page || !view) {
    throw new Error("The frame has no page.");
  }

  // A browser takes the signal of any window. Here the class is that of Node, which an element of the frame refuses.
  vi.stubGlobal("AbortController", view.AbortController);
  onTestFinished(() => {
    frame.remove();
    vi.unstubAllGlobals();
  });
  render(createPortal(draw(page), page.body));

  return { page, screen: within(page.body), user: userEvent.setup({ document: page }), view };
}

interface RenameProps {
  readonly page: Document;
}

/** A drawer in the frame that state opens, so that no trigger part of it gives the focus back. */
function Rename({ page }: RenameProps): ReactNode {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
      >
        Rename
      </button>
      <Drawer container={page.body} open={open} onOpenChange={setOpen}>
        <DrawerContent>
          <DrawerTitle>Name</DrawerTitle>
          <DrawerDescription>What others see.</DrawerDescription>
          <input aria-label="Name" />
        </DrawerContent>
      </Drawer>
    </>
  );
}

/** Shows a toast in the frame, and gives it back. */
async function showToast({ screen, view }: ReturnType<typeof renderInFrame>): Promise<HTMLElement> {
  // jsdom has none, and Sonner asks for it on a press.
  view.Element.prototype.setPointerCapture = () => {};
  onTestFinished(() => {
    act(() => {
      toast.dismiss();
    });
  });
  act(() => {
    toast("Saved", { duration: Number.POSITIVE_INFINITY });
  });

  return screen.findByRole("listitem");
}

/** Waits for the timers and the frame in which the libraries answer. */
async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
  });
}

describe("in a frame", () => {
  test("a list of tabs brings the one with the focus in view", () => {
    stubLayout();
    const { screen } = renderInFrame(() => (
      <Tabs defaultValue="one">
        <TabsList>
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
      </Tabs>
    ));
    const list = screen.getByRole("tablist");
    const tab = screen.getByRole("tab", { name: "Two" });

    list.getBoundingClientRect = () => new DOMRect(0, 0, 150, 32);
    tab.getBoundingClientRect = () => new DOMRect(100, 0, 100, 32);
    act(() => {
      tab.focus();
    });

    expect(list.scrollLeft).toBeGreaterThan(0);
  });

  test("a panel has the name of its trigger when that has an id of its own", () => {
    const { screen } = renderInFrame(() => (
      <>
        <Tabs defaultValue="files">
          <TabsList>
            <TabsTrigger id="own-tab" value="files">
              Files
            </TabsTrigger>
          </TabsList>
          <TabsContent value="files">Three</TabsContent>
        </Tabs>
        <Accordion defaultValue="teams" type="single">
          <AccordionItem value="teams">
            <AccordionTrigger id="own-trigger">Teams</AccordionTrigger>
            <AccordionContent>Two</AccordionContent>
          </AccordionItem>
        </Accordion>
      </>
    ));

    expect(screen.getByRole("tabpanel")).toHaveAccessibleName("Files");
    expect(screen.getByRole("region")).toHaveAccessibleName("Teams");
  });

  test("a refused form gives the focus to the control that people see", () => {
    stubLayout();
    const { page, screen } = renderInFrame(() => (
      <form>
        <Checkbox required aria-label="Terms" name="terms" />
      </form>
    ));

    const twin = page.querySelector<HTMLElement>("input:invalid");
    const handleBlur = vi.fn();

    act(() => {
      twin?.focus();
    });
    expect(screen.getByRole("checkbox", { name: "Terms" })).toHaveFocus();

    // Firefox takes its message down once the twin says that it was left.
    twin?.addEventListener("blur", handleBlur);
    fireEvent.click(screen.getByRole("checkbox", { name: "Terms" }));
    expect(handleBlur).toHaveBeenCalledTimes(1);
  });

  test("a press on a field's own label leaves the focus in the field", async () => {
    const onBlur = vi.fn();
    const { screen, user } = renderInFrame(() => (
      <InputGroup>
        <InputGroupAddon>
          <Label htmlFor="address">https://</Label>
        </InputGroupAddon>
        <InputGroupInput id="address" onBlur={onBlur} />
      </InputGroup>
    ));

    await user.click(screen.getByText("https://"));
    await user.click(screen.getByText("https://"));

    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(onBlur).not.toHaveBeenCalled();
  });

  test("a closed drawer gives the focus back to what opened it", async () => {
    const { screen, user } = renderInFrame((page) => <Rename page={page} />);

    await user.click(screen.getByRole("button", { name: "Rename" }));
    await user.click(screen.getByRole("textbox"));
    await user.keyboard("{Escape}");
    await settle();

    expect(screen.getByRole("button", { hidden: true, name: "Rename" })).toHaveFocus();
  });

  test("a drawer makes room for the keyboard by the part of the frame that shows, not of the page", () => {
    vi.stubGlobal("visualViewport", Object.assign(new EventTarget(), { height: 100, scale: 1 }));
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });

    const { screen } = renderInFrame((page) => {
      Object.assign(page.defaultView!, {
        innerHeight: 500,
        visualViewport: Object.assign(new EventTarget(), { height: 300, scale: 1 }),
      });
      Object.assign(page.defaultView!.Element.prototype, { getAnimations: () => [], scrollIntoView: () => {} });

      return (
        <Drawer open container={page.body}>
          <DrawerContent>
            <DrawerTitle>Name</DrawerTitle>
            <DrawerDescription>What others see.</DrawerDescription>
          </DrawerContent>
        </Drawer>
      );
    });

    expect(screen.getByRole("dialog").style.getPropertyValue("--keyboard-height")).toBe("200px");
  });

  test("the focus goes from a toast to the field that a press gives it to", async () => {
    const frame = renderInFrame(() => (
      <>
        <input aria-label="Name" />
        <input aria-label="Email" />
        <Toaster />
      </>
    ));
    const { screen, user } = frame;
    const saved = await showToast(frame);

    await user.click(screen.getByRole("textbox", { name: "Name" }));
    await user.click(screen.getByText("Saved"));
    expect(saved).toHaveFocus();

    await user.click(screen.getByRole("textbox", { name: "Email" }));
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveFocus();
  });

  test("a toast is dark when the page of the frame is", async () => {
    const frame = renderInFrame(() => <Toaster />);

    await showToast(frame);
    await act(async () => {
      frame.page.documentElement.classList.add("dark");
      await Promise.resolve();
    });
    expect(frame.page.querySelector("[data-sonner-toaster]")).toHaveAttribute("data-sonner-theme", "dark");
  });

  test("Escape in a toast leaves the drawer under it open", async () => {
    const onOpenChange = vi.fn();
    const frame = renderInFrame((page) => (
      <>
        <Drawer open container={page.body} onOpenChange={onOpenChange}>
          <DrawerContent>
            <DrawerTitle>Name</DrawerTitle>
            <DrawerDescription>What others see.</DrawerDescription>
            <input aria-label="Name" />
          </DrawerContent>
        </Drawer>
        <Toaster />
      </>
    ));
    const saved = await showToast(frame);

    act(() => {
      saved.focus();
    });
    expect(saved).toHaveFocus();

    await frame.user.keyboard("{Escape}");
    await settle();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  test("the sidebar hears its key, and leaves it to a text field", () => {
    const onOpenChange = vi.fn();
    const { page, screen } = renderInFrame(() => (
      <SidebarProvider onOpenChange={onOpenChange}>
        <SidebarTrigger />
        <input aria-label="Title" />
      </SidebarProvider>
    ));

    fireEvent.keyDown(screen.getByRole("textbox"), { key: "b", metaKey: true });
    expect(onOpenChange).not.toHaveBeenCalled();

    fireEvent.keyDown(page.body, { key: "b", metaKey: true });
    expect(onOpenChange.mock.calls).toEqual([[false]]);
  });

  test("a panel of a navigation menu stays inside the frame", async () => {
    const layout = stubLayout();
    const menu = new DOMRect(200, 0, 300, 36);
    const { screen } = renderInFrame((page) => {
      const { prototype } = page.defaultView!.HTMLElement;

      vi.spyOn(prototype, "offsetParent", "get").mockReturnValue(page.body);
      vi.spyOn(prototype, "offsetWidth", "get").mockReturnValue(400);
      vi.spyOn(page.body, "getBoundingClientRect").mockReturnValue(menu);
      vi.spyOn(page.documentElement, "clientWidth", "get").mockReturnValue(500);
      vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(2000);

      return (
        <NavigationMenu defaultValue="docs" viewport={false}>
          <NavigationMenuList>
            <NavigationMenuItem value="docs">
              <NavigationMenuTrigger>Docs</NavigationMenuTrigger>
              <NavigationMenuContent data-testid="panel">Guides</NavigationMenuContent>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      );
    });

    layout.report();
    // Radix hears of the panel's new place in a moment.
    await act(() => Promise.resolve());

    // It ends with the menu, since the frame has no room for it from the start.
    expect(screen.getByTestId("panel").style.translate).toBe(`${menu.width - 400}px`);
  });

  describe("a chart's tooltip", () => {
    function renderChart(): ReturnType<typeof renderInFrame> {
      return renderInFrame(() => (
        <>
          <ChartContainer config={{ desktop: { label: "Desktop" } }}>
            <BarChart
              data={[
                { desktop: 186, month: "January" },
                { desktop: 305, month: "February" },
                { desktop: 237, month: "March" },
              ]}
            >
              <XAxis dataKey="month" />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="desktop" isAnimationActive={false} />
            </BarChart>
          </ChartContainer>
          <button type="button">After</button>
        </>
      ));
    }

    test("shows its point again when the keyboard comes back", async () => {
      const { screen, user } = renderChart();

      await user.tab();
      await user.keyboard("{ArrowRight}");
      await user.tab();
      expect(screen.queryByText("305")).not.toBeInTheDocument();

      await user.tab({ shift: true });
      await settle();
      expect(screen.getByText("305")).toBeInTheDocument();
    });

    test.each(["mouse", "touch"])("follows the keys after a %s has shown another point", async (pointerType) => {
      const { screen, user, view } = renderChart();
      const chart = screen.getByRole("application");
      const pointer = { bubbles: true, clientX: 300, clientY: 100, pointerType };

      // Recharts waits with a signal for the end of a tap, and jsdom takes only one of the frame's own.
      vi.stubGlobal("AbortController", view.AbortController);
      onTestFinished(() => {
        vi.unstubAllGlobals();
      });

      await user.tab();
      fireEvent(chart, new view.PointerEvent(pointerType === "touch" ? "pointerdown" : "pointermove", pointer));
      fireEvent.mouseMove(chart, pointer);

      if (pointerType === "touch") {
        fireEvent(chart, new view.PointerEvent("click", pointer));
      }

      await settle();
      expect(screen.getByText("237")).toBeInTheDocument();

      await user.keyboard("{ArrowRight}");
      expect(screen.getByText("305")).toBeInTheDocument();
    });
  });
});

describe("the source", () => {
  const files = readdirSync(SOURCE, { encoding: "utf8", recursive: true }).filter((file) => /\.tsx?$/.test(file));

  test("tells what an element is without the classes of the script's own window", () => {
    const classes = files.flatMap((file) =>
      [...readFileSync(join(SOURCE, file), "utf8").matchAll(/\binstanceof (\w+)/g)].map(([, name = ""]) => name),
    );

    expect(classes.filter((name) => !LANGUAGE.has(name))).toEqual([]);
  });

  test("looks for an element in the page of the part, not in the script's own", () => {
    const asks = files.flatMap((file) =>
      [...readFileSync(join(SOURCE, file), "utf8").matchAll(/(?<![\w.])document\.\w+/g)].map(
        ([ask]) => `${file}: ${ask}`,
      ),
    );

    // The cookie and the root's breakpoint belong to the app, wherever it draws its sidebar.
    expect(asks).toEqual([
      "components/sidebar.tsx: document.cookie",
      "components/sidebar.tsx: document.documentElement",
    ]);
  });
});
