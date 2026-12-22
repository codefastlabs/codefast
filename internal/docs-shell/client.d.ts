// Ambient types for the module the docs-shell Vite plugin serves; a site lists this file in its tsconfig `types`.
// The shell's API pages read the docs-api modules, which every site serves (empty without an outline), so their types
// come with the shell's.
/// <reference types="@internal/docs-api/client" />

declare module "virtual:docs-shell/packages" {
  /** Each published package's `package.json` facts and current release, keyed by its folder name. */
  export const packages: Readonly<
    Record<
      string,
      {
        readonly dependencies: ReadonlyArray<string>;
        readonly description: string;
        readonly exports: ReadonlyArray<string>;
        readonly license: string;
        readonly node: string;
        readonly palettes: ReadonlyArray<{
          readonly dark: { readonly primary: string; readonly primaryForeground: string; readonly ring: string };
          readonly id: string;
          readonly light: { readonly primary: string; readonly primaryForeground: string; readonly ring: string };
        }>;
        readonly peers: ReadonlyArray<{ readonly name: string; readonly optional: boolean; readonly range: string }>;
        readonly release: { readonly breaking: boolean; readonly date?: string | undefined };
        readonly version: string;
      }
    >
  >;
}

declare module "virtual:docs-shell/commands" {
  /** One flag or value option of a command, as its usage spells it. */
  export interface CommandOption {
    readonly flags: string;
    readonly help: string;
    /** The placeholder of an option that takes a value; absent for a boolean flag. */
    readonly value?: string | undefined;
  }

  /** A command as `describeCommands()` gives it, with the file its spec lives in. */
  export interface CommandEntry {
    readonly configKey?: string | undefined;
    readonly description: string;
    readonly group: "audit" | "write";
    readonly name: string;
    readonly options: ReadonlyArray<CommandOption>;
    readonly source: string;
    readonly target: { readonly help: string };
  }

  /** One captured run: its arguments after `codefast`, its exit code and everything it printed. */
  export interface CommandCapture {
    readonly args: ReadonlyArray<string>;
    readonly exitCode: number;
    readonly output: string;
  }

  /** The site's command reference, or `null` on a site whose package has none. */
  export const commandReference: {
    readonly commands: ReadonlyArray<CommandEntry>;
    /** The file the CLI registers its commands in, from the repository root. */
    readonly source: string;
  } | null;
  /** Every captured run, by file name without `.json`. */
  export const captures: Readonly<Record<string, CommandCapture>>;
}
