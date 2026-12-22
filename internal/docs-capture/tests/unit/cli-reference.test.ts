import { captureFileName, commandSourcePath } from "#cli-reference";

describe("captureFileName", () => {
  it("names a capture after its arguments", () => {
    expect(captureFileName(["audit:links"])).toBe("audit-links.json");
    expect(captureFileName(["audit:links", "--json"])).toBe("audit-links-json.json");
    expect(captureFileName(["since:stamp", "--dry-run"])).toBe("since-stamp-dry-run.json");
  });
});

describe("commandSourcePath", () => {
  it("finds an audit under its own folder and any other command under its area", () => {
    expect(commandSourcePath("audit:links")).toBe("src/audit/links/command.ts");
    expect(commandSourcePath("audit")).toBe("src/audit/command.ts");
    expect(commandSourcePath("exports:generate")).toBe("src/exports/command.ts");
  });
});
