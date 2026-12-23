// @vitest-environment node

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import tailwindcss from "@tailwindcss/postcss";
import postcss from "postcss";
import type { Container, Root } from "postcss";

import { contrastRatio, mixOklab, parseOklch, readPalette } from "#tests/unit/support/contrast";
import type { ColorScheme } from "#tests/unit/support/contrast";

const demosDirectory = join(import.meta.dirname, "../../../docs/demos");
const themesDirectory = join(import.meta.dirname, "../../../src/css/themes");
const stylesheets = readdirSync(demosDirectory).filter((file) => file.endsWith(".css"));

/** Compiles a stylesheet as an app's Tailwind would, from the folder the guides' stylesheets sit in. */
async function compile(css: string): Promise<Root> {
  const { root } = await postcss([tailwindcss()]).process(css, { from: join(demosDirectory, "app.css") });

  return root;
}

function readDemo(name: string): string {
  return readFileSync(join(demosDirectory, name), "utf8");
}

/** Lists what the rules with one selector declare for a property, in cascade order, in one cascade layer or in none. */
function declaredValues(root: Root, selector: string, property: string, layer?: string): Array<string> {
  const values: Array<string> = [];
  const read = (container: Container) => {
    container.each((node) => {
      if (node.type === "rule" && node.selectors.includes(selector)) {
        node.each((child) => {
          if (child.type === "decl" && child.prop === property) {
            values.push(child.value);
          }
        });
      }
    });
  };

  if (layer === undefined) {
    read(root);
  } else {
    root.walkAtRules("layer", (atRule) => {
      if (atRule.params === layer && atRule.nodes !== undefined) {
        read(atRule);
      }
    });
  }

  return values;
}

function hasRule(root: Root, selector: string): boolean {
  let found = false;

  root.walkRules((rule) => {
    found ||= rule.selectors.includes(selector);
  });

  return found;
}

const tailwind = '@import "tailwindcss";\n';
const palette = '@import "@codefast/ui/css/themes/neutral.css";\n';
const preset = '@import "@codefast/ui/css/preset.css";\n';

describe("the stylesheets the guides show", () => {
  test.each(stylesheets)("%s compiles", async (name) => {
    const root = await compile(readDemo(name));

    expect(root.nodes.length).toBeGreaterThan(0);
  });

  test("the product's tokens are the last ones declared, so they win", async () => {
    const root = await compile(readDemo("product-styles.css"));

    expect(declaredValues(root, ":root", "--primary").at(-1)).toBe("oklch(0.5 0.2 290)");
    expect(declaredValues(root, ".dark", "--primary").at(-1)).toBe("oklch(0.8 0.11 290)");
    expect(declaredValues(root, ":root", "--radius").at(-1)).toBe("0.75rem");
    expect(declaredValues(root, ":root", "--font-heading").at(-1)).toContain("Fraunces Variable");
  });

  test("a second stylesheet that references the first emits its own rules alone", async () => {
    const root = await compile(readDemo("second-stylesheet.css"));

    expect(hasRule(root, ".invoice-total")).toBe(true);
    expect(hasRule(root, "*")).toBe(false);
  });

  test("the marker the missing-styles guide searches for counts full builds alone", async () => {
    const builtIn = async (name: string) =>
      (await compile(readDemo(name))).toString().match(/text-size-adjust/g)?.length ?? 0;

    expect(await builtIn("styles.css")).toBe(1);
    expect(await builtIn("second-stylesheet.css")).toBe(0);
  });

  test("the product card shows the values the product's stylesheet declares", () => {
    const card = readDemo("product-card.tsx");
    const [, light = "", dark = ""] =
      /:root \{([\s\S]*?)\}[\s\S]*?\.dark \{([\s\S]*?)\}/.exec(readDemo("product-styles.css")) ?? [];
    const classesOf = (block: string, variant: string) =>
      [...block.matchAll(/(--[\w-]+): ([^;]+);/g)].map(
        ([, name, value]) => `${variant}[${name}:${value?.replaceAll(" ", "_")}]`,
      );

    for (const className of [...classesOf(light, ""), ...classesOf(dark, "dark:")]) {
      expect(card).toContain(className);
    }
  });

  test.each<[ColorScheme, string, string]>([
    ["light", "oklch(0.5 0.2 290)", "oklch(0.985 0 0)"],
    ["dark", "oklch(0.8 0.11 290)", "oklch(0.205 0 0)"],
  ])("the product's primary color reads at 4.5:1 in %s", (scheme, primaryText, foregroundText) => {
    const token = readPalette(join(themesDirectory, "stone.css"), scheme, "no-preference");
    const primary = parseOklch(primaryText);
    const foreground = parseOklch(foregroundText);

    expect(contrastRatio(foreground, primary)).toBeGreaterThan(4.5);
    expect(contrastRatio(foreground, mixOklab(primary, token("--foreground"), 0.2))).toBeGreaterThan(4.5);
    expect(contrastRatio(primary, token("--background"))).toBeGreaterThan(4.5);
    expect(contrastRatio(primary, token("--card"))).toBeGreaterThan(4.5);
  });
});

describe("what the missing-styles guide says goes wrong", () => {
  test("without the preset, no component class is compiled", async () => {
    expect(hasRule(await compile(tailwind + palette), ".bg-primary")).toBe(false);
    expect(hasRule(await compile(tailwind + palette + preset), ".bg-primary")).toBe(true);
  });

  test("without a palette, the classes are compiled and their tokens have no value", async () => {
    const root = await compile(tailwind + preset);

    expect(hasRule(root, ".bg-primary")).toBe(true);
    expect(declaredValues(root, ":root", "--primary")).toEqual([]);
  });

  test("Tailwind after the preset resets the border color the preset gives every element", async () => {
    const inOrder = await compile(tailwind + palette + preset);
    const tailwindLast = await compile(palette + preset + tailwind);
    const lastBorder = (root: Root) =>
      ["border", "border-color"].map((property) => declaredValues(root, "*", property, "base"));

    expect(lastBorder(inOrder)).toEqual([["0 solid"], ["var(--color-border)"]]);
    // Both rules are still there; what changes is which comes last.
    const order: Array<string> = [];

    tailwindLast.walkAtRules("layer", (layer) => {
      if (layer.params === "base") {
        layer.walkDecls(/^border(?:-color)?$/, (declaration) => {
          if (
            declaration.parent?.type === "rule" &&
            (declaration.parent as Container & { selector: string }).selector.startsWith("*")
          ) {
            order.push(declaration.prop);
          }
        });
      }
    });

    expect(order.at(-1)).toBe("border");
  });

  test("a token in a layer, or before the preset, loses to the package's own", async () => {
    const own = ":root { --primary: red; --radius: 2rem; }\n";
    const layered = await compile(`${tailwind}${palette}${preset}@layer base { ${own} }`);
    const early = await compile(`${tailwind}${palette}${own}${preset}`);

    // An unlayered declaration beats a layered one, wherever it is written.
    expect(declaredValues(layered, ":root", "--primary").at(-1)).toBe("oklch(0.205 0 0)");
    expect(declaredValues(layered, ":root", "--primary", "base").at(-1)).toBe("red");
    expect(declaredValues(early, ":root", "--primary").at(-1)).toBe("red");
    expect(declaredValues(early, ":root", "--radius").at(-1)).toBe("0.375rem");
  });
});
