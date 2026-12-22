import type { CaptureTarget } from "#capture";
import { cliCaptures, cliCommands } from "#cli-reference";
import { nodeExamples } from "#node-examples";
import { tsconfigDiagnostics, tsconfigPresets } from "#tsconfig-presets";

/**
 * Every capture target in the repository, in the order they run.
 *
 * @remarks
 * A new generated reference joins this list as one more target.
 */
export const CAPTURE_TARGETS: ReadonlyArray<CaptureTarget> = [
  nodeExamples({ examplesDir: "packages/di/examples", name: "di-examples", packageDir: "packages/di" }),
  cliCommands({ packageDir: "packages/cli" }),
  cliCaptures({ packageDir: "packages/cli" }),
  tsconfigPresets({ packageDir: "packages/typescript-config" }),
  tsconfigDiagnostics({ packageDir: "packages/typescript-config" }),
];
