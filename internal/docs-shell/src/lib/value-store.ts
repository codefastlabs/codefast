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
 * Creates a store that starts with `initial`. `follow` runs while a part of the page reads the value, for one that also
 * changes with something outside the page's own code; what it returns ends that.
 *
 * @since 0.0.3
 */
export function createValueStore<Value>(initial: Value, follow?: () => () => void): ValueStore<Value> {
  const listeners = new Set<() => void>();
  let current = initial;
  let unfollow: (() => void) | undefined;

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

    if (listeners.size === 1) {
      unfollow = follow?.();
    }

    return () => {
      listeners.delete(listener);

      if (listeners.size === 0) {
        unfollow?.();
      }
    };
  }

  function useValue(): Value {
    return useSyncExternalStore(subscribe, get, getInitial);
  }

  return { get, set, useValue };
}
