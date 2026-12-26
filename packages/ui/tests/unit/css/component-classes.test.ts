import { render, screen } from "@testing-library/react";
import type { Root } from "postcss";
import { createElement } from "react";

import { Accordion, AccordionContent, AccordionItem } from "#components/accordion";
import { Menubar, MenubarMenu, MenubarTrigger } from "#components/menubar";
import { MessageScrollerContent, MessageScrollerProvider } from "#components/message-scroller";
import { ScrollArea } from "#components/scroll-area";
import {
  SidebarGroupAction,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuSkeleton,
  SidebarSeparator,
} from "#components/sidebar";
import { Tabs, TabsList, TabsTrigger } from "#components/tabs";
import { compilePreset } from "#tests/unit/support/stylesheet";
import { scrollAreaScrollbarVariants } from "#variants/scroll-area";
import { sheetContentVariants } from "#variants/sheet";
import { sidebarMenuButtonVariants } from "#variants/sidebar";

/**
 * Reads the class a utility's selector styles, without its escapes or the conditions a variant adds. `group` and `peer`
 * name the other element first, inside `:where()`.
 */
function classNameOf(selector: string): string {
  const own = selector.replaceAll(/:where\((?:[^()]|\([^()]*\))*\)/g, "");

  return (/\.((?:\\.|[\w-])+)/.exec(own)?.[1] ?? "").replaceAll("\\", "");
}

/** Lists what an element's classes declare for a property, in cascade order: the preset's variants add no specificity. */
function declaredValues(root: Root, className: string, property: string): Array<string> {
  const classNames = new Set(className.split(" "));
  const values: Array<string> = [];

  root.walkAtRules("layer", (layer) => {
    if (layer.params !== "utilities") {
      return;
    }

    layer.each((node) => {
      if (node.type === "rule" && classNames.has(classNameOf(node.selector))) {
        node.walkDecls(property, (declaration) => {
          values.push(declaration.value);
        });
      }
    });
  });

  return values;
}

/** Reads how many spacing steps a compiled length is, and gives `NaN` for any other length. */
function spacingSteps(value = ""): number {
  return value === "var(--spacing)" ? 1 : Number(/^calc\(var\(--spacing\) \* ([\d.]+)\)$/.exec(value)?.[1]);
}

describe("component classes, compiled", () => {
  let root: Root;

  beforeAll(async () => {
    root = await compilePreset();
  });

  test.each([
    ["sm", "1.5"],
    ["md", "2"],
    ["lg", "2.5"],
    [undefined, "2.5"],
  ] as const)("a %s scroll area's scrollbars are %s spacing steps thick", (size, steps) => {
    const thickness = `calc(var(--spacing) * ${steps})`;
    const vertical = scrollAreaScrollbarVariants({ orientation: "vertical", size });
    const horizontal = scrollAreaScrollbarVariants({ orientation: "horizontal", size });

    expect(declaredValues(root, vertical, "width").at(-1)).toBe(thickness);
    // The vertical bar's full height is declared for its own orientation only.
    expect(
      declaredValues(root, horizontal, "height")
        .filter((value) => value !== "100%")
        .at(-1),
    ).toBe(thickness);
  });

  test("an open accordion section has no height of its own, so it grows with its text", () => {
    render(
      createElement(
        Accordion,
        { defaultValue: "shipping", type: "single" },
        createElement(AccordionItem, { value: "shipping" }, createElement(AccordionContent, null, "Two working days.")),
      ),
    );

    expect(declaredValues(root, screen.getByText("Two working days.").className, "height")).toEqual([]);
  });

  test("a scroll area is a column, so a max height shrinks the part that scrolls", () => {
    const { container } = render(createElement(ScrollArea, null, "Releases"));
    const className = container.querySelector('[data-slot="scroll-area"]')?.className ?? "";

    expect(declaredValues(root, className, "display")).toEqual(["flex"]);
    expect(declaredValues(root, className, "flex-direction")).toEqual(["column"]);
  });

  test.each(["left", "right"] as const)("a %s sheet slides from the other side under right to left", (side) => {
    for (const property of ["--tw-enter-translate-x", "--tw-exit-translate-x"]) {
      const offsets = declaredValues(root, sheetContentVariants({ side }), property);
      const isFromLeft = offsets.map((offset) => offset.includes("-1"));

      // The left-to-right rule comes first, the right-to-left one last.
      expect(isFromLeft.at(0)).toBe(side === "left");
      expect(isFromLeft.at(-1)).toBe(side === "right");
    }
  });

  // A build for the browsers that Tailwind names turns `:dir()` into a list of languages, so a page in English that is
  // right to left would get the other side.
  test("a class for one reading direction goes by the `dir` attribute around it too", () => {
    const selectors: Array<string> = [];

    root.walkRules(/:dir\(/, ({ selector }) => {
      if (!/\[dir="(?:ltr|rtl)"\] \*/.test(selector)) {
        selectors.push(selector);
      }
    });

    expect(selectors).toEqual([]);
  });

  test("a list from the server opens at a mark at its end, or above its last turn", () => {
    render(createElement(MessageScrollerProvider, null, createElement(MessageScrollerContent)));

    const { className } = screen.getByRole("log");
    const targets: Array<string> = [];

    root.walkAtRules("keyframes", (keyframes) => {
      if (keyframes.params === "snap-once") {
        keyframes.walkDecls("scroll-snap-align", ({ value }) => void targets.push(value));
      }
    });

    expect(declaredValues(root, className, "animation")).toEqual(["var(--animate-snap-once)"]);
    expect(targets).toEqual(["start"]);
    // A browser that cannot place one box by another drops the second and opens at the end.
    expect(declaredValues(root, className, "bottom").toSorted()).toEqual([
      "0px",
      "anchor(--message-scroller-turn top,0px)",
    ]);
  });

  test("a panel that fades in place has nothing else in its motion", () => {
    const declared: Array<[name: string, properties: ReadonlyArray<string>]> = [];

    root.walkAtRules("keyframes", (keyframes) => {
      if (/^fade-(?:in|out)-place$/.test(keyframes.params)) {
        const properties = new Set<string>();

        keyframes.walkDecls(({ prop }) => void properties.add(prop));
        declared.push([keyframes.params, [...properties]]);
      }
    });

    expect(declared).toEqual([
      ["fade-in-place", ["opacity"]],
      ["fade-out-place", ["opacity"]],
    ]);
  });

  test("a tab in a list that scrolls keeps its outline and its bar inside, where the list does not cut them off", () => {
    render(
      createElement(
        Tabs,
        null,
        createElement(TabsList, { variant: "line" }, createElement(TabsTrigger, { value: "a" }, "General")),
      ),
    );

    const { className } = screen.getByRole("tab", { name: "General" });
    const [resting, scrolling] = declaredValues(root, className, "outline-offset");

    expect(resting).toBe("2px");
    expect(scrolling).toBe("calc(2px * -1)");
    expect(declaredValues(root, className, "bottom").at(-1)).toBe("-1px");
  });

  test("a menubar trigger draws an outline while the keyboard is on it", () => {
    render(createElement(Menubar, null, createElement(MenubarMenu, null, createElement(MenubarTrigger, null, "File"))));

    const { className } = screen.getByRole("menuitem", { name: "File" });

    expect(declaredValues(root, className, "outline-style").at(-1)).toBe("solid");
    expect(declaredValues(root, className, "outline-color")).toEqual(["var(--ring)"]);
  });

  test("a sidebar's separator leaves its width to its margins, so it ends inside the sidebar", () => {
    const { container } = render(createElement(SidebarSeparator));
    const className = container.querySelector('[data-slot="sidebar-separator"]')?.className ?? "";

    const widths = declaredValues(root, className, "width");

    expect(widths).toContain("auto");
    expect(widths).not.toContain("100%");
  });

  test.each([
    ["group", SidebarGroupAction],
    ["menu", SidebarMenuAction],
  ] as const)("a sidebar's %s action is a 24px target", (_, Action) => {
    render(createElement(Action, null, "More"));

    const { className } = screen.getByRole("button", { name: "More" });

    // The icon inside has a width of its own, declared by the same element's classes.
    expect(declaredValues(root, className, "width")).toContain("calc(var(--spacing) * 6)");
    expect(declaredValues(root, className, "aspect-ratio")).toEqual(["1 / 1"]);
  });

  describe.each(["default", "sm", "lg"] as const)("in a %s sidebar row", (size) => {
    test.each([
      ["an action", createElement(SidebarMenuAction), "width"],
      ["a badge", createElement(SidebarMenuBadge), "height"],
    ] as const)("%s sits in the middle", (_, part, side) => {
      const { container } = render(part);
      const className = container.firstElementChild?.className ?? "";
      const classNameForSize = className
        .split(" ")
        .filter((name) => name.startsWith(`peer-data-[size=${size}]/menu-button:`))
        .join(" ");

      // An element's own size comes before the one it gives an icon inside it.
      const rowHeight = spacingSteps(declaredValues(root, sidebarMenuButtonVariants({ size }), "height").at(0));
      const partHeight = spacingSteps(declaredValues(root, className, side).at(0));
      const top = spacingSteps(declaredValues(root, classNameForSize, "top").at(-1));

      expect(rowHeight).toBeGreaterThan(partHeight);
      expect(top + partHeight + top).toBe(rowHeight);
    });
  });

  test.each([
    ["with", true, 2],
    ["without", false, 1],
  ] as const)("a sidebar's loading row %s an icon is filled with the sidebar's border color", (_, showIcon, count) => {
    const { container } = render(createElement(SidebarMenuSkeleton, { showIcon }));
    const bars = container.querySelectorAll('[data-slot="skeleton"]');

    expect(bars).toHaveLength(count);

    for (const { className } of bars) {
      expect(declaredValues(root, className, "--tw-gradient-from")).toEqual(["var(--sidebar-border)"]);
      expect(declaredValues(root, className, "--tw-gradient-to")).toEqual(["var(--sidebar-border)"]);
    }
  });
});
