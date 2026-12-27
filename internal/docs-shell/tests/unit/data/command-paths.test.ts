import { COMMANDS_PATH, commandSlug, commandUrl } from "#data/command-paths";

describe("command paths", () => {
  it("turns each colon of a command name into a hyphen", () => {
    expect(commandSlug("audit:di-display-names")).toBe("audit-di-display-names");
    expect(commandSlug("audit")).toBe("audit");
    expect(commandUrl("exports:generate")).toBe(`${COMMANDS_PATH}/exports-generate`);
  });
});
