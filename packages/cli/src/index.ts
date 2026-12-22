/**
 * The `@codefast/cli` public API: run the CLI in-process, describe its commands, and author a typed
 * `codefast.config.*`.
 */

export type { RunCliOptions } from "#cli";
export { runCli } from "#cli";
export type { CommandDescription, CommandGroup, CommandOptionDescription } from "#commands";
export { describeCommands } from "#commands";
export { defineConfig } from "#core/config/define-config";
export type {
  AfterWriteHook,
  AuditConfig,
  AuditSection,
  CodefastConfig,
  DocsAuditSection,
  ExportsConfig,
  ImportRule,
  SinceConfig,
} from "#core/config/schema";
