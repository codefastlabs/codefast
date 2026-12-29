import type { Binder } from "#core/binding-builders";
import type { BindingDeclaration, DeclaredBinding } from "#core/binding-declaration";
import { asDeclaredBinding } from "#core/binding-declaration";

// ── Branded types (runtime symbols for branding) ─────────────────────────────────────────────────────────────────────

const SYNC_MODULE_BRAND: unique symbol = Symbol("di:sync-module");
const ASYNC_MODULE_BRAND: unique symbol = Symbol("di:async-module");

/**
 * Key for what a module applies when it loads: its setup callback, or a declared module's
 * declarations. A symbol (not exported from the package root) keeps it out of autocomplete.
 *
 * @since 0.5.0-canary.7
 */
export const MODULE_SETUP: unique symbol = Symbol("di:module-setup");

/**
 * A named, reusable group of bindings a container applies synchronously via `load()`.
 *
 * @since 0.3.16-canary.0
 */
export interface SyncModule {
  readonly name: string;
  readonly [SYNC_MODULE_BRAND]: true;
  readonly [MODULE_SETUP]: ((builder: ModuleBuilder) => void) | ReadonlyArray<DeclaredBinding>;
}

/**
 * A named group of bindings whose setup is async, applied via `loadAsync()`.
 *
 * @since 0.3.16-canary.0
 */
export interface AsyncModule {
  readonly name: string;
  readonly [ASYNC_MODULE_BRAND]: true;
  readonly [MODULE_SETUP]: (builder: AsyncModuleBuilder) => Promise<void>;
}

// ── Builder interfaces ───────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The binding surface a sync module's setup callback receives.
 *
 * @since 0.3.16-canary.0
 */
export interface ModuleBuilder extends Binder {
  /** Loads modules this one needs, to be bound together with it. Unloading this one releases them. */
  import(...modules: Array<SyncModule>): void;
}

/**
 * The binding surface an async module's setup callback receives; its `import` accepts async modules too.
 *
 * @since 0.3.16-canary.0
 */
export interface AsyncModuleBuilder extends Binder {
  /**
   * Loads modules this one needs, async ones too. It returns before an async one is done: the load of this module waits
   * for that, once its own setup has ended. Unloading this one releases them.
   */
  import(...modules: Array<SyncModule | AsyncModule>): void;
}

// ── Static factories ─────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The module factory: `create` and `fromBindings` for a sync module, `createAsync` for an async one.
 *
 * @since 0.3.16-canary.0
 */
export const Module = {
  /** Creates a module from a setup that adds its bindings, which a container runs when it loads the module. */
  create(name: string, setup: (builder: ModuleBuilder) => void): SyncModule {
    return {
      name,
      [SYNC_MODULE_BRAND]: true as const,
      [MODULE_SETUP]: setup,
    };
  },
  /**
   * Creates a module from a list of `binding()` declarations, each of which was checked where it was written.
   *
   * @throws `InvalidBindingDeclarationError` for an entry that `binding()` did not create.
   */
  fromBindings(name: string, declarations: ReadonlyArray<BindingDeclaration>): SyncModule {
    // Copied, so a later write to the caller's list cannot change what the module loads. Not frozen:
    // every load walks this list, and V8 reads a frozen array's elements on a slower path.
    const declared = declarations.map((declaration, index) => asDeclaredBinding(declaration, name, index));
    return {
      name,
      [SYNC_MODULE_BRAND]: true as const,
      [MODULE_SETUP]: declared,
    };
  },
  /** Creates a module whose setup is async, so that it takes `loadAsync()` to load. */
  createAsync(name: string, setup: (builder: AsyncModuleBuilder) => Promise<void>): AsyncModule {
    return {
      name,
      [ASYNC_MODULE_BRAND]: true as const,
      [MODULE_SETUP]: setup,
    };
  },
};

/**
 * Narrows a module union to `SyncModule` by checking its brand.
 *
 * @since 0.3.16-canary.0
 */
export function isSyncModule(module: SyncModule | AsyncModule): module is SyncModule {
  return (module as Partial<SyncModule>)[SYNC_MODULE_BRAND] === true;
}
