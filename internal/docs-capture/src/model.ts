/**
 * What the generators write for a docs site, as the site reads it. Types alone, which import nothing: a site type-checks
 * them without the cli's source or Node's types.
 */

/**
 * One flag or value option of a command, as its usage spells it.
 *
 * @since 0.0.1
 */
export interface CommandOption {
  readonly flags: string;
  readonly help: string;
  /** The placeholder of an option that takes a value, such as `ref`; absent for a boolean flag. */
  readonly value?: string | undefined;
}

/**
 * A command as the cli's `describeCommands()` gives it, with the file its spec lives in.
 *
 * @since 0.0.1
 */
export interface CommandEntry {
  /** The dotted key of its section in `codefast.config.*`, such as `audit.links`; absent when it reads none. */
  readonly configKey?: string | undefined;
  readonly description: string;
  readonly group: "audit" | "write";
  readonly name: string;
  readonly options: ReadonlyArray<CommandOption>;
  /** The file of its spec, from the repository root. */
  readonly source: string;
  readonly target: { readonly help: string };
}

/**
 * The command reference a cli site renders.
 *
 * @since 0.0.1
 */
export interface CommandReference {
  readonly commands: ReadonlyArray<CommandEntry>;
  /** The file the CLI registers its commands in, from the repository root. */
  readonly source: string;
}

/**
 * One captured run: its arguments after `codefast`, its exit code and everything it printed, in order.
 *
 * @since 0.0.1
 */
export interface CommandCapture {
  readonly args: ReadonlyArray<string>;
  readonly exitCode: number;
  readonly output: string;
}

/**
 * One compiler option a preset file sets, with its value as the JSON holds it.
 *
 * @since 0.0.1
 */
export interface PresetOption {
  readonly name: string;
  readonly value: unknown;
}

/**
 * One compiler option a project gets from a preset, with the file that decides it.
 *
 * @since 0.0.1
 */
export interface ResolvedPresetOption extends PresetOption {
  /** The preset file the value comes from, such as `base.json`. */
  readonly setIn: string;
}

/**
 * One preset of a typescript-config package, read from its JSON.
 *
 * @since 0.0.1
 */
export interface PresetEntry {
  /** What the file says it is, in its `display`. */
  readonly description: string;
  /** The preset file it extends. */
  readonly extends?: string | undefined;
  /** The file's name, as `exports` lists it. */
  readonly file: string;
  /** The file's name without its extension, such as `library`. */
  readonly name: string;
  /** For a build overlay, the preset file it goes over. */
  readonly overlays?: string | undefined;
  /** The options the file sets itself, in its own order. */
  readonly own: ReadonlyArray<PresetOption>;
  /** Every option a project gets, by name; an overlay's are those of the preset it goes over with its own on top. */
  readonly resolved: ReadonlyArray<ResolvedPresetOption>;
  /** The file, from the repository root. */
  readonly source: string;
}

/**
 * The preset reference a typescript-config site renders.
 *
 * @since 0.0.1
 */
export interface PresetReference {
  /** Every preset in the order `exports` lists them, the overlays last. */
  readonly presets: ReadonlyArray<PresetEntry>;
  /** The manifest that exports the presets, from the repository root. */
  readonly source: string;
}
