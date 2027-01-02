import type { CaptureTarget } from "#capture";
import { cliCaptures, cliCommands } from "#cli-reference";
import { compilerAnswers } from "#compiler-answers";
import { nodeExamples, nodeScript } from "#node-examples";
import { tsconfigDiagnostics, tsconfigPresets } from "#tsconfig-presets";

/**
 * Every capture target in the repository, in the order they run.
 *
 * @remarks
 * A new generated reference joins this list as one more target.
 *
 * @since 0.0.1
 */
export const CAPTURE_TARGETS: ReadonlyArray<CaptureTarget> = [
  nodeExamples({ examplesDir: "packages/di/examples", name: "di-examples", packageDir: "packages/di" }),
  nodeScript({
    name: "di-ask-why",
    output: "docs/captures/ask-why.json",
    packageDir: "packages/di",
    script: "docs/demos/ask-why.ts",
  }),
  nodeScript({
    name: "di-pick-binding",
    output: "docs/captures/pick-binding.json",
    packageDir: "packages/di",
    script: "docs/demos/pick-binding.ts",
  }),
  compilerAnswers({
    name: "di-ask-compiler",
    output: "docs/captures/ask-compiler.json",
    packageDir: "packages/di",
    source: "docs/demos/checkout-service.ts",
  }),
  cliCommands({ packageDir: "packages/cli" }),
  cliCaptures({ packageDir: "packages/cli" }),
  tsconfigPresets({ packageDir: "packages/typescript-config" }),
  tsconfigDiagnostics({ packageDir: "packages/typescript-config" }),
];
