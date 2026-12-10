import { describe, expect, it } from "vitest";

import type { EngineViolation } from "#audit/engines/domain/violation";
import { describeViolation, violationText } from "#audit/engines/domain/violation";

const pinOff: EngineViolation = {
  kind: "pin-off-node-version",
  packageName: "@x/site",
  pin: "24.x",
  nodeVersion: "26.8.2",
};

describe("violationText", () => {
  it("names a runtime pin by its range, found at the engines field", () => {
    expect(violationText(pinOff)).toEqual({ text: 'engines.node "24.x"', needle: '"engines"' });
  });
});

describe("describeViolation", () => {
  it("points a runtime pin off .node-version at the release CI tests on", () => {
    expect(describeViolation(pinOff)).toBe(
      "runs on a line other than .node-version 26.8.2, which CI develops and tests on — pin its major",
    );
  });

  it("offers the runtime pin form beside the floor form for an unparsable range", () => {
    expect(describeViolation({ kind: "unparsable-floor", packageName: "@x/lib", range: "^24.0.0" })).toBe(
      'write the floor as ">=X.Y.Z", or pin a private package\'s runtime line as "N.x"',
    );
  });
});
