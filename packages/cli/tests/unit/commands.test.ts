import { describe, expect, it } from "vitest";

import { AUDITS } from "#audit/command";
import { describeCommands } from "#commands";

describe("describeCommands", () => {
  const commands = describeCommands();
  const byName = new Map(commands.map((command) => [command.name, command]));

  it("lists the writers, then `audit` and one `audit:<name>` per audit", () => {
    expect(commands.filter((command) => command.group === "write").map((command) => command.name)).toEqual([
      "exports:generate",
      "publish:prepare",
      "since:stamp",
    ]);
    expect(commands.filter((command) => command.group === "audit").map((command) => command.name)).toEqual([
      "audit",
      ...AUDITS.map((audit) => `audit:${audit.name}`),
    ]);
  });

  it("names each command's config section, and none for publish:prepare", () => {
    expect(byName.get("exports:generate")?.configKey).toBe("exports");
    expect(byName.get("since:stamp")?.configKey).toBe("since");
    expect(byName.get("audit")?.configKey).toBe("audit");
    expect(byName.get("audit:links")?.configKey).toBe("audit.links");
    expect(byName.get("audit:tailwind-rtl")?.configKey).toBe("audit.tailwindRtl");
    expect(byName.get("publish:prepare")).not.toHaveProperty("configKey");
  });

  it("spells the shared flags first, then the command's own, and a value option with its placeholder", () => {
    expect(byName.get("audit:docs")?.options.map((option) => option.flags)).toEqual([
      "--json",
      "-v, --verbose",
      "--fix",
      "--base <ref>",
    ]);
    expect(byName.get("audit:docs")?.options.at(-1)?.value).toBe("ref");
    expect(byName.get("exports:generate")?.options.map((option) => option.flags)).toEqual([
      "--json",
      "-v, --verbose",
      "--dry-run",
      "--check",
    ]);
  });

  it("is plain data that survives JSON", () => {
    expect(JSON.parse(JSON.stringify(commands))).toEqual(commands);
  });
});
