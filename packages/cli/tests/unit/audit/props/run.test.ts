import { describe, expect, it, vi } from "vitest";

import type { ConstituentKind } from "#audit/props/domain/props-intersection";
import { runPropsAudit } from "#audit/props/run";
import type { PropsTypeProbe } from "#audit/props/type-probe";
import { AppError } from "#core/errors";
import { err, ok } from "#core/result";
import { createAuditContext } from "#tests/unit/support/audit-context";

/** A probe that resolves every part by its text, standing in for the type server. */
function fakeProbe(kindsByText: Record<string, ConstituentKind>, dispose: () => void = () => {}): PropsTypeProbe {
  return {
    forFile: () => ({
      canHold: (_, name) => name !== "onNarrowed",
      kindsOf: (parts) => parts.map(({ text }) => kindsByText[text] ?? "object"),
    }),
    dispose,
  };
}

describe("runPropsAudit", () => {
  it("reports what the probe resolves to object parts, keeps a union, and disposes the probe", async () => {
    const { context } = await createAuditContext({
      "packages/a/src/a.tsx": [
        "type BoxProps = Base & { b: string };",
        "type PickProps = Choice & { c: string };",
      ].join("\n"),
      "packages/a/src/plain.ts": "export const plain = 1;\n",
    });
    const dispose = vi.fn();

    const result = await runPropsAudit(context, async () => ok(fakeProbe({ Choice: "union" }, dispose)));

    expect(result.ok && result.value).toMatchObject({
      scannedFiles: 2,
      findings: [{ file: "packages/a/src/a.tsx", line: 1 }],
    });
    expect(dispose).toHaveBeenCalledTimes(1);
  });

  it("reports an inline props parameter of object parts, and keeps one over a union", async () => {
    const { context } = await createAuditContext({
      "packages/a/src/a.tsx": [
        "function Box(props: Base & { b: string }) {}",
        "function Pick(props: Choice & { c: string }) {}",
        "function Plain(props: Base) {}",
      ].join("\n"),
    });

    const result = await runPropsAudit(context, async () => ok(fakeProbe({ Choice: "union" })));

    expect(result.ok && result.value.findings).toMatchObject([
      { file: "packages/a/src/a.tsx", line: 1, text: "Base & { b: string }" },
    ]);
  });

  it("reports a handler that a caller's replaces, and passes one that no caller can give", async () => {
    const { context } = await createAuditContext({
      "packages/a/src/a.tsx": [
        "function Box(props: BoxProps) {",
        "  return <div onClick={own} {...props} />;",
        "}",
        "function Narrowed(props: NarrowedProps) {",
        "  return <div onNarrowed={own} {...props} />;",
        "}",
      ].join("\n"),
    });

    const result = await runPropsAudit(context, async () => ok(fakeProbe({})));

    expect(result.ok && result.value.findings).toMatchObject([
      { file: "packages/a/src/a.tsx", line: 2, text: "onClick={own}" },
    ]);
  });

  it("never starts the type server for a tree without a candidate", async () => {
    const { context } = await createAuditContext({ "src/plain.ts": 'type PlainProps = ComponentProps<"div">;\n' });
    const createProbe = vi.fn(async () => ok(fakeProbe({})));

    const result = await runPropsAudit(context, createProbe);

    expect(result.ok && result.value).toMatchObject({ findings: [], scannedFiles: 1 });
    expect(createProbe).not.toHaveBeenCalled();
  });

  it("returns the error the type server reports when it cannot start", async () => {
    const { context } = await createAuditContext({ "src/a.tsx": "type BoxProps = Base & { b: string };\n" });
    const missing = new AppError("INFRA_FAILURE", "no type server");

    const result = await runPropsAudit(context, async () => err(missing));

    expect(result).toEqual({ ok: false, error: missing });
  });
});
