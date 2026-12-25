import { join } from "node:path";

import tailwindcss from "@tailwindcss/postcss";
import { render, screen } from "@testing-library/react";
import postcss from "postcss";
import type { Root } from "postcss";
import { createElement } from "react";

import { Menubar, MenubarMenu, MenubarTrigger } from "#components/menubar";
import { SidebarGroupAction, SidebarMenuAction, SidebarMenuSkeleton, SidebarSeparator } from "#components/sidebar";
import { scrollAreaScrollbarVariants } from "#variants/scroll-area";
import { sheetContentVariants } from "#variants/sheet";

const cssDirectory = join(import.meta.dirname, "../../../src/css");

/** Compiles the preset, which scans the package's own source, as an app's Tailwind would. */
async function compilePreset(): Promise<Root> {
  const entry = '@import "tailwindcss" source(none);\n@import "./preset.css";';
  const { root } = await postcss([tailwindcss()]).process(entry, { from: join(cssDirectory, "app.css") });

  return root;
}

/** Reads the first class in a utility's selector, without its escapes or the conditions a variant adds. */
function classNameOf(selector: string): string {
  return (/\.((?:\\.|[\w-])+)/.exec(selector)?.[1] ?? "").replaceAll("\\", "");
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

  test.each(["left", "right"] as const)("a %s sheet slides from the other side under right to left", (side) => {
    for (const property of ["--tw-enter-translate-x", "--tw-exit-translate-x"]) {
      const offsets = declaredValues(root, sheetContentVariants({ side }), property);
      const isFromLeft = offsets.map((offset) => offset.includes("-1"));

      // The left-to-right rule comes first, the right-to-left one last.
      expect(isFromLeft.at(0)).toBe(side === "left");
      expect(isFromLeft.at(-1)).toBe(side === "right");
    }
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

  test("a sidebar's loading row is filled with the sidebar's border color, not the muted one", () => {
    const { container } = render(createElement(SidebarMenuSkeleton, { showIcon: true }));
    const bars = container.querySelectorAll('[data-slot="skeleton"]');

    expect(bars).toHaveLength(2);

    for (const { className } of bars) {
      expect(declaredValues(root, className, "--tw-gradient-from")).toEqual(["var(--sidebar-border)"]);
      expect(declaredValues(root, className, "--tw-gradient-to")).toEqual(["var(--sidebar-border)"]);
    }
  });
});
