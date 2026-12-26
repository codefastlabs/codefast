/**
 * A promise that also carries React's `status`/`value` fields, so `use()` reads it synchronously once it has settled.
 *
 * @remarks
 * React sets the same fields itself on a promise it has seen; setting them on load means a page that a loader already
 * awaited never suspends on first render, during prerender or hydration.
 */
function track<Value>(promise: Promise<Value>): Promise<Value> {
  const fields: { status: "fulfilled" | "pending"; value?: Value } = Object.assign(promise, {
    status: "pending" as const,
  });

  void promise.then((value) => {
    fields.status = "fulfilled";
    fields.value = value;
  });

  return promise;
}

/**
 * The function that starts loading a chunk of `loaders`, once each, and hands back a promise that React's `use()` reads
 * synchronously once it has settled. It throws for a name `loaders` lacks: `No <what> "<name>"`.
 *
 * @param loaders - The loader of each chunk, by name.
 * @param what - What a chunk is, for the error.
 *
 * @since 0.0.3
 */
export function moduleCache<Module>(
  loaders: Readonly<Record<string, (() => Promise<Module>) | undefined>>,
  what: string,
): (name: string) => Promise<Module> {
  const modules = new Map<string, Promise<Module>>();

  return (name) => {
    let module = modules.get(name);

    if (!module) {
      const load = loaders[name];

      if (!load) {
        throw new Error(`No ${what} "${name}"`);
      }

      module = track(load());
      modules.set(name, module);
    }

    return module;
  };
}
