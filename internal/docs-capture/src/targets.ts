import type { CaptureTarget } from "#capture";
import { nodeExamples } from "#node-examples";

/**
 * Every capture target in the repository, in the order they run.
 *
 * @remarks
 * A new generated reference (the cli commands, the typescript-config presets) joins this list as one more target.
 *
 * @since 0.0.0
 */
export const CAPTURE_TARGETS: ReadonlyArray<CaptureTarget> = [
  nodeExamples({ examplesDir: "packages/di/examples", name: "di-examples", packageDir: "packages/di" }),
];
