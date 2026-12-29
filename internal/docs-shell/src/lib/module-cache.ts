import { patiently } from "#lib/patiently";

/**
 * Says that the script of a module did not come, or broke as it ran.
 *
 * @since 0.0.4
 */
export class ModuleLoadError extends Error {
  override readonly name = "ModuleLoadError";
}

/**
 * A module the build puts in a script of its own. A route's loader and a render both ask for it, and each needs another
 * answer where the script does not come.
 *
 * @since 0.0.4
 */
export interface SplitModule<Module> {
  /** What a render hands to `use()`: it waits until the script has come, and in the browser it never rejects. */
  readonly arrival: () => Promise<Module>;
  /** What a loader awaits: it rejects with a {@link ModuleLoadError}, and the next call asks for the script again. */
  readonly load: () => Promise<Module>;
}

/** A promise with the fields React reads, so that `use()` finds what has come without waiting. */
interface ReadablePromise<Value> extends Promise<Value> {
  status?: "fulfilled";
  value?: Value;
}

function splitModule<Module>(start: () => Promise<Module>, label: string): SplitModule<Module> {
  const { promise, reject, resolve } = Promise.withResolvers<Module>();
  const readable: ReadablePromise<Module> = promise;
  let request: Promise<Module> | undefined;
  let isAwaited = false;

  function load(): Promise<Module> {
    request ??= start().then(
      (module) => {
        readable.status = "fulfilled";
        readable.value = module;
        resolve(module);

        return module;
      },
      (cause: unknown) => {
        request = undefined;

        throw new ModuleLoadError(`The ${label} did not load`, { cause });
      },
    );

    return request;
  }

  function arrival(): Promise<Module> {
    if (!isAwaited) {
      isAwaited = true;
      // `load` settles the promise; this only asks until it does.
      patiently(load).catch(reject);
    }

    return promise;
  }

  return { arrival, load };
}

/**
 * The function that finds a module of `loaders`, the same one for a name each time. It throws for a name `loaders`
 * lacks: `No <what> "<name>"`.
 *
 * @param loaders - What loads each module, by name.
 * @param what - What a module is, for the errors.
 *
 * @since 0.0.3
 */
export function moduleCache<Module>(
  loaders: Readonly<Record<string, (() => Promise<Module>) | undefined>>,
  what: string,
): (name: string) => SplitModule<Module> {
  const modules = new Map<string, SplitModule<Module>>();

  return (name) => {
    let module = modules.get(name);

    if (!module) {
      const start = loaders[name];

      if (!start) {
        throw new Error(`No ${what} "${name}"`);
      }

      module = splitModule(start, `${what} "${name}"`);
      modules.set(name, module);
    }

    return module;
  };
}
