import { useSyncExternalStore } from "react";

/**
 * One value that parts of the page far from each other share, kept outside React's tree.
 *
 * @since 0.0.3
 */
export interface ValueStore<Value> {
  readonly get: () => Value;
  readonly set: (next: Value) => void;
  /** Reads the value and follows it; the server, and so the prerendered page, has the one the store started with. */
  readonly useValue: () => Value;
}

/**
 * Creates a store that starts with `initial`.
 *
 * @since 0.0.3
 */
export function createValueStore<Value>(initial: Value): ValueStore<Value> {
  const listeners = new Set<() => void>();
  let current = initial;

  function get(): Value {
    return current;
  }

  function getInitial(): Value {
    return initial;
  }

  function set(next: Value): void {
    if (Object.is(next, current)) {
      return;
    }

    current = next;

    for (const listener of listeners) {
      listener();
    }
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  }

  function useValue(): Value {
    return useSyncExternalStore(subscribe, get, getInitial);
  }

  return { get, set, useValue };
}
