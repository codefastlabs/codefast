import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";

import type { FunctionComponent, ReactNode } from "react";
import { isValidElement } from "react";

type Part = FunctionComponent<{ children?: ReactNode }>;

function sourceOf(module: string): string {
  const path = join(import.meta.dirname, "../../src", module);

  return readFileSync(existsSync(`${path}.tsx`) ? `${path}.tsx` : `${path}.ts`, "utf8");
}

/** Whether a server can run a module: neither that nor what it imports calls a hook, up to a client module. */
function holdsNoState(module: string): boolean {
  const source = sourceOf(module);

  if (source.includes('"use client"')) {
    return true;
  }

  const imports = [...source.matchAll(/^import (?!type )[^"]*"#([^"]+)"/gm)].map(([, path = ""]) => path);

  return !/\b(?:use|use[A-Z]\w*|createContext\w*)(?:<[^()]*>)?\(/.test(source) && imports.every(holdsNoState);
}

const modules = readdirSync(join(import.meta.dirname, "../../src/components"))
  .map((file) => basename(file, ".tsx"))
  .filter((name) => holdsNoState(`components/${name}`));

describe("the parts that hold no state", () => {
  const parts = new Map<unknown, string>();

  beforeAll(async () => {
    for (const name of modules) {
      const module: Record<string, unknown> = await import(`#components/${name}`);

      for (const [part, value] of Object.entries(module)) {
        if (typeof value === "function" && /^[A-Z]/.test(part)) {
          parts.set(value, part);
        }
      }
    }
  });

  /** Stands in for a server action, the one function that React sends to the browser. */
  const action = (): void => {};

  /** Lists the props with a function that a server component cannot hand on, which is any but the action. */
  function functionsIn(node: unknown): Array<string> {
    if (Array.isArray(node)) {
      return node.flatMap(functionsIn);
    }

    if (!isValidElement<Record<string, unknown>>(node)) {
      return [];
    }

    if (parts.has(node.type)) {
      return functionsIn((node.type as Part)(node.props));
    }

    return Object.entries(node.props).flatMap(([name, value]) =>
      typeof value === "function" && value !== action ? [name] : functionsIn(value),
    );
  }

  test.each([
    ["", {}, ["PopoverContent onFocus"]],
    [
      ", also with a value that the app holds",
      { checked: true, onCheckedChange: action, onValueChange: action, value: "a" },
      ["PopoverContent onFocus", "Radio onChange"],
    ],
  ])("can be drawn by a server component, but for those that handle an event themselves%s", (_, props, expected) => {
    const names = [...parts].flatMap(([part, name]) =>
      functionsIn((part as Part)({ children: "Content", ...props })).map((prop) => `${name} ${prop}`),
    );

    expect(names.toSorted()).toEqual(expected);
  });
});
