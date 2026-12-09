import { changelogMarksBreaking } from "#node/package-metadata";

const CHANGELOG = `# @codefast/example

## 0.3.0

### Minor Changes

- abc123: **Breaking:** \`resolve\` throws on a missing token.

## 0.2.1

### Patch Changes

- def456: Fixes a typo.

## 0.2.0

- **Breaking:** an older break.
`;

describe("changelogMarksBreaking", () => {
  it("finds a breaking mark in the version's own entry", () => {
    expect(changelogMarksBreaking(CHANGELOG, "0.3.0")).toBe(true);
  });

  it("stops at the next version's heading", () => {
    expect(changelogMarksBreaking(CHANGELOG, "0.2.1")).toBe(false);
  });

  it("reads the last entry to the end of the file", () => {
    expect(changelogMarksBreaking(CHANGELOG, "0.2.0")).toBe(true);
  });

  it("is false for a version with no entry", () => {
    expect(changelogMarksBreaking(CHANGELOG, "9.9.9")).toBe(false);
  });
});
