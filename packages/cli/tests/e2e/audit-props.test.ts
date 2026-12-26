import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { AuditReport } from "#audit/domain/types";
import { runCli } from "#cli";
import { logger } from "#core/logger";

// Each alias stands for one judgement the type server has to make; the comment names it.
const PROPS_SOURCE = [
  "export interface Base { a?: string }",
  "interface Extra { b?: string }",
  'export type Choice = { kind: "one" } | { kind: "many" };',
  "export type BoxProps = Base & { c?: string }; // object parts: reported",
  "export type ChoiceProps = Choice & { d?: string }; // a union part: kept",
  "export type PlainProps = Base; // a plain alias: not a candidate",
  "export type ScopedProps<P> = P & { scope?: string }; // a type-parameter part: kept",
  "export type PartialProps<T> = Partial<T> & { e?: string }; // a mapped type over a type parameter: kept",
  "export type ScopedBoxProps = ScopedProps<Base & Extra>; // object parts passed to a wrapper: reported",
  "export type BrokenProps = Missing & { f?: string }; // an unresolved part: reported",
  "",
].join("\n");

// Each component's first parameter stands for one inline judgement; the comment names it.
const COMPONENT_SOURCE = [
  'import type { Base, Choice } from "./props";',
  "export function Inline(props: Base & { g?: string }) { return props; } // object parts: reported",
  "export function InlineChoice(props: Choice & { h?: string }) { return props; } // a union part: kept",
  "export function InlinePlain(props: Base) { return props; } // no intersection: not a candidate",
  "",
].join("\n");

// Each component sets a handler beside its caller's props; the comment names what the props' type says of it.
const HANDLER_SOURCE = [
  "interface Host { onClick?: () => void; ref?: object }",
  "const own = (): void => {};",
  "export function Given(props: Host) { return <i onClick={own} {...props} />; } // the props have it: reported",
  'export function Omitted(props: Omit<Host, "onClick">) { return <b onClick={own} {...props} />; } // left out: kept',
  "export function Forbidden(props: { onClick?: never }) { return <u onClick={own} {...props} />; } // typed never: kept",
  "export function Either(props: { ref: object } | { id: string }) { return <s ref={own} {...props} />; } // one member: reported",
  "export function Generic<P extends Host>({ ref, ...props }: P) { return <q onClick={own} {...props} />; } // reported",
  "export function Broken(props: Missing) { return <p onClick={own} {...props} />; } // unresolved: reported",
  "",
].join("\n");

let fixtureDir: string;
let exitCode: number;
let reported: Array<string>;
let reportedHandlers: Array<{ line: number; message: string }>;

// Runs the audit command in-process, so the type server it spawns is the one subprocess and coverage sees the probe.
beforeAll(async () => {
  fixtureDir = realpathSync(mkdtempSync(path.join(tmpdir(), "codefast-audit-props-")));
  writeFileSync(path.join(fixtureDir, "package.json"), JSON.stringify({ name: "props-fixture", private: true }));
  writeFileSync(
    path.join(fixtureDir, "tsconfig.json"),
    JSON.stringify({ compilerOptions: { strict: true, noEmit: true, types: [] }, include: ["src"] }),
  );
  mkdirSync(path.join(fixtureDir, "src"));
  writeFileSync(path.join(fixtureDir, "src", "props.ts"), PROPS_SOURCE);
  writeFileSync(path.join(fixtureDir, "src", "components.tsx"), COMPONENT_SOURCE);
  writeFileSync(path.join(fixtureDir, "src", "handlers.tsx"), HANDLER_SOURCE);

  const previousExitCode = process.exitCode;
  process.exitCode = undefined;
  const out = vi.spyOn(logger, "out").mockImplementation(() => {});
  const cwd = vi.spyOn(process, "cwd").mockReturnValue(fixtureDir);
  try {
    exitCode = await runCli(["node", "codefast", "audit:props", fixtureDir, "--json"]);
    const summary = JSON.parse(String(out.mock.calls[0]?.[0])) as { result: AuditReport };
    const isInHandlers = ({ file }: { file: string }): boolean => file.endsWith("handlers.tsx");
    reported = summary.result.findings
      .filter((finding) => !isInHandlers(finding))
      .map(({ text }) => /type (\w+)/.exec(text)?.[1] ?? text);
    reportedHandlers = summary.result.findings.filter(isInHandlers).map(({ line, message }) => ({ line, message }));
  } finally {
    process.exitCode = previousExitCode;
    out.mockRestore();
    cwd.mockRestore();
  }
}, 60_000);

afterAll(() => {
  rmSync(fixtureDir, { recursive: true, force: true });
});

describe("audit:props over a real type server", () => {
  it("reports a props intersection of object types, and exits non-zero", () => {
    expect(exitCode).toBe(1);
    expect(reported).toContain("BoxProps");
    expect(reported).toContain("ScopedBoxProps");
  });

  it("keeps an intersection whose part is a union", () => {
    expect(reported).not.toContain("ChoiceProps");
  });

  it("keeps an intersection over a type parameter, bare or mapped", () => {
    expect(reported).not.toContain("ScopedProps");
    expect(reported).not.toContain("PartialProps");
  });

  it("does not report a plain alias", () => {
    expect(reported).not.toContain("PlainProps");
  });

  it("reports an inline props parameter of object types, and keeps one whose part is a union", () => {
    expect(reported).toContain("Base & { g?: string }");
    expect(reported).not.toContain("Choice & { h?: string }");
  });

  it("reports a part that does not resolve instead of letting it pass, and ignores a plain annotation", () => {
    expect(reported).toStrictEqual(["Base & { g?: string }", "BoxProps", "ScopedBoxProps", "BrokenProps"]);
  });

  it("reports a handler or a ref the caller's props can hold, by one member of a union or a type parameter too", () => {
    expect(reportedHandlers).toMatchObject([
      { line: 3, message: expect.stringContaining("a caller's `onClick` replaces it") },
      { line: 6, message: expect.stringContaining("a caller's `ref` replaces it") },
      { line: 7, message: expect.stringContaining("a caller's `onClick` replaces it") },
      { line: 8, message: expect.stringContaining("`props` did not resolve to a type") },
    ]);
  });
});
